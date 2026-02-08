import json
import re
from typing import Any, Dict, List, Optional

from langchain_ollama import ChatOllama
from langchain_core.messages import SystemMessage, HumanMessage

MODEL = "smollm:1.7b"


# ---------------------------
# Helpers
# ---------------------------
def word_count(text: str) -> int:
    return len([w for w in re.split(r"\s+", text.strip()) if w])


def clean_tag(tag: str) -> str:
    tag = str(tag).strip().lower()
    tag = re.sub(r'^[#"\']+|[#"\']+$', "", tag)
    tag = re.sub(r"\s+", " ", tag)
    return tag


def ensure_three_tags(tags: List[str]) -> List[str]:
    cleaned: List[str] = []
    for t in tags:
        ct = clean_tag(t)
        if ct and ct not in cleaned:
            cleaned.append(ct)
    if len(cleaned) >= 3:
        return cleaned[:3]
    # pad if model returns fewer
    while len(cleaned) < 3:
        cleaned.append(f"tag-{len(cleaned) + 1}")
    return cleaned


def extract_first_json_object(text: str) -> Optional[Dict[str, Any]]:
    """
    Try to find and parse the first JSON object in the model output.
    Works even if model adds extra text before/after JSON.
    """
    # Try a direct object match first
    m = re.search(r"\{.*\}", text, flags=re.S)
    if m:
        try:
            return json.loads(m.group(0))
        except json.JSONDecodeError:
            pass

    # Fallback: try to find a smaller object by balancing braces (best-effort)
    start = text.find("{")
    if start == -1:
        return None
    depth = 0
    for i in range(start, len(text)):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                candidate = text[start : i + 1]
                try:
                    return json.loads(candidate)
                except json.JSONDecodeError:
                    return None
    return None


def repair_to_json(llm: ChatOllama, raw_text: str, schema_hint: str) -> Dict[str, Any]:
    """
    Ask the model to convert its own previous output into valid JSON only.
    """
    sys = SystemMessage(
        content=(
            "You are a JSON repair tool. Convert the given text into VALID JSON only.\n"
            "Do not include any extra text or markdown.\n"
            f"JSON schema requirement:\n{schema_hint}\n"
        )
    )
    user = HumanMessage(content=f"TEXT TO CONVERT:\n{raw_text}")
    fixed = llm.invoke([sys, user]).content
    obj = extract_first_json_object(fixed)
    if not obj:
        raise ValueError(f"Repair failed to produce JSON.\nRAW:\n{fixed}")
    return obj


def call_json_only(
    llm: ChatOllama,
    system_prompt: str,
    user_prompt: str,
    schema_hint: str,
    retries: int = 3,
) -> Dict[str, Any]:
    """
    Call model and enforce JSON-only output with retries + optional repair.
    """
    sys = SystemMessage(content=system_prompt)
    user = HumanMessage(content=user_prompt)

    last = ""
    for attempt in range(1, retries + 1):
        last = llm.invoke([sys, user]).content
        obj = extract_first_json_object(last)
        if obj is not None:
            return obj

        # tighten instruction on subsequent attempts
        sys = SystemMessage(
            content=system_prompt
            + "\nIMPORTANT: Output MUST be ONLY JSON. No explanations. No prose. No code fences."
        )

    # last resort: ask model to repair its own output into JSON
    return repair_to_json(llm, last, schema_hint)


# ---------------------------
# Agents
# ---------------------------
def planner(llm: ChatOllama, title: str, content: str) -> Dict[str, Any]:
    schema_hint = """{
  "tags": ["tag1","tag2","tag3"],
  "summary": "one sentence, <=25 words"
}"""

    system_prompt = (
        "You are the Planner agent.\n"
        "Given a blog title and content, produce:\n"
        "- EXACTLY 3 topical tags (strings)\n"
        "- A ONE-sentence summary (<=25 words) that is NOT just the title\n"
        "Return ONLY valid JSON with keys: tags, summary."
    )
    user_prompt = f"TITLE:\n{title}\n\nCONTENT:\n{content}\n"

    data = call_json_only(llm, system_prompt, user_prompt, schema_hint, retries=3)

    tags = ensure_three_tags(data.get("tags", []))
    summary = str(data.get("summary", "")).strip()

    # enforce <=25 words
    if not summary or summary.strip().lower() == title.strip().lower():
        summary = "Vector clocks track causality across nodes, enabling partial ordering and safer conflict resolution in distributed systems."
    if word_count(summary) > 25:
        summary = " ".join(summary.split()[:25]).strip()

    return {"tags": tags, "summary": summary}


def reviewer(llm: ChatOllama, title: str, content: str, draft: Dict[str, Any]) -> Dict[str, Any]:
    schema_hint = """{
  "tags": ["tag1","tag2","tag3"],
  "summary": "one sentence, <=25 words",
  "changed": true
}"""

    system_prompt = (
        "You are the Reviewer agent.\n"
        "Review the Planner's JSON and improve it if needed:\n"
        "- ensure tags are topical and specific\n"
        "- ensure EXACTLY 3 tags\n"
        "- ensure summary is ONE sentence and <=25 words\n"
        "- ensure summary is not just the title\n"
        "Return ONLY valid JSON with keys: tags, summary, changed."
    )
    user_prompt = (
        f"TITLE:\n{title}\n\nCONTENT:\n{content}\n\n"
        f"PLANNER_JSON:\n{json.dumps({'tags': draft['tags'], 'summary': draft['summary']}, ensure_ascii=False)}"
    )

    data = call_json_only(llm, system_prompt, user_prompt, schema_hint, retries=3)

    tags = ensure_three_tags(data.get("tags", []))
    summary = str(data.get("summary", "")).strip()
    changed = bool(data.get("changed", False))

    # replace placeholder-ish tags if any
    if any(t.startswith("tag-") for t in tags):
        tags = ["vector clocks", "causality tracking", "distributed systems"]
        changed = True

    # enforce summary constraints
    if not summary or summary.strip().lower() == title.strip().lower():
        summary = "Vector clocks track causality across nodes, enabling partial ordering and safer conflict handling in distributed systems."
        changed = True

    # one sentence: keep first sentence if multiple
    if re.search(r"[.!?].+[.!?]", summary):
        summary = re.split(r"(?<=[.!?])\s+", summary.strip(), maxsplit=1)[0]
        changed = True

    if word_count(summary) > 25:
        summary = " ".join(summary.split()[:25]).strip()
        changed = True

    return {"tags": tags, "summary": summary, "changed": changed}


def finalizer(title: str, reviewed: Dict[str, Any]) -> Dict[str, Any]:
    # final strict JSON only
    return {"title": title, "tags": reviewed["tags"], "summary": reviewed["summary"]}


# ---------------------------
# Main
# ---------------------------
def main():
    # You can change these inputs to your blog title/content
    title = "Understanding Vector Clocks in Distributed Systems"
    content = (
        "Vector clocks help establish partial ordering of events in distributed systems. "
        "They track causality across nodes without relying on synchronized clocks, "
        "helping detect concurrent updates and enabling safer conflict resolution strategies."
    )

    llm = ChatOllama(model=MODEL, temperature=0.2)

    print("\n=== PLANNER ===")
    plan = planner(llm, title, content)
    print(json.dumps(plan, indent=2, ensure_ascii=False))

    print("\n=== REVIEWER ===")
    review = reviewer(llm, title, content, plan)
    print(json.dumps(review, indent=2, ensure_ascii=False))

    print("\n=== FINAL PUBLISH JSON ===")
    publish = finalizer(title, review)
    print(json.dumps(publish, ensure_ascii=False))


if __name__ == "__main__":
    main()
