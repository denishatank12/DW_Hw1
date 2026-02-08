"use client"

import React from "react"

import { useRef, useCallback, useState } from "react"

// Closure to track submission count (Part II, Q5)
function createSubmissionCounter() {
  let count = 0
  return () => {
    count++
    return count
  }
}

const submissionCounter = createSubmissionCounter()

export default function BlogForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const [submissionCount, setSubmissionCount] = useState(0)
  const [lastSubmission, setLastSubmission] = useState<Record<string, unknown> | null>(null)

  // Arrow function for validation (Part II, Q1)
  const validateForm = useCallback((content: string, termsChecked: boolean): boolean => {
    // Q1a: Verify blog content > 25 characters
    if (content.length <= 25) {
      alert("Blog content should be more than 25 characters")
      return false
    }
    // Q1b: Verify terms checkbox is checked
    if (!termsChecked) {
      alert("You must agree to the terms and conditions")
      return false
    }
    return true
  }, [])

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()

      const form = formRef.current
      if (!form) return

      const formData = new FormData(form)
      const title = formData.get("title") as string
      const author = formData.get("author") as string
      const email = formData.get("email") as string
      const content = formData.get("content") as string
      const category = formData.get("category") as string
      const terms = formData.get("terms") === "on"

      // Validate using arrow function (Part II, Q1)
      if (!validateForm(content, terms)) {
        return
      }

      // Part II, Q2: Convert form data to JSON string and log
      const formObject = { title, author, email, content, category, terms }
      const jsonString = JSON.stringify(formObject)
      console.log("Form data as JSON string:", jsonString)

      // Parse the JSON back
      const parsedObject = JSON.parse(jsonString)

      // Part II, Q3: Object destructuring to extract title and email
      const { title: extractedTitle, email: extractedEmail } = parsedObject
      console.log("Destructured title:", extractedTitle)
      console.log("Destructured email:", extractedEmail)

      // Part II, Q4: Spread operator to add submissionDate
      const updatedObject = {
        ...parsedObject,
        submissionDate: new Date().toISOString(),
      }
      console.log("Updated object with submissionDate:", updatedObject)

      // Part II, Q5: Closure to track submission count
      const count = submissionCounter()
      console.log("Form submission count:", count)

      setSubmissionCount(count)
      setLastSubmission(updatedObject)
    },
    [validateForm]
  )

  return (
    <div className="flex min-h-screen flex-col items-center bg-background px-4 py-10">
      <div className="w-full max-w-2xl">
        {/* Part I, Q2: Heading tag (h1 renders biggest font) */}
        <h1 className="mb-8 text-center text-4xl font-bold text-foreground">My Blog Platform</h1>

        {/* Part I, Q3: Blog form */}
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="flex flex-col gap-6 rounded-xl border border-border bg-card p-8 shadow-sm"
        >
          {/* Q3a: Blog title input - required, autofocus */}
          <div className="flex flex-col gap-2">
            <label htmlFor="title" className="text-sm font-medium text-foreground">
              Blog Title
            </label>
            <input
              type="text"
              id="title"
              name="title"
              placeholder="Enter the title of your blog"
              required
              autoFocus
              className="rounded-lg border border-input bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Q3b: Author name input - required */}
          <div className="flex flex-col gap-2">
            <label htmlFor="author" className="text-sm font-medium text-foreground">
              Author Name
            </label>
            <input
              type="text"
              id="author"
              name="author"
              placeholder="Enter your name"
              required
              className="rounded-lg border border-input bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Q3c: Email input - required */}
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-medium text-foreground">
              Email Address
            </label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="Enter your email"
              required
              className="rounded-lg border border-input bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Q3d: Textarea for blog content - required */}
          <div className="flex flex-col gap-2">
            <label htmlFor="content" className="text-sm font-medium text-foreground">
              Blog Content
            </label>
            <textarea
              id="content"
              name="content"
              placeholder="Write your content here..."
              required
              rows={6}
              className="resize-y rounded-lg border border-input bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          {/* Q3e: Category dropdown */}
          <div className="flex flex-col gap-2">
            <label htmlFor="category" className="text-sm font-medium text-foreground">
              Category
            </label>
            <select
              id="category"
              name="category"
              className="rounded-lg border border-input bg-background px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="Technology">Technology</option>
              <option value="Lifestyle">Lifestyle</option>
              <option value="Travel">Travel</option>
              <option value="Education">Education</option>
            </select>
          </div>

          {/* Q3f: Checkbox for terms and conditions */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="terms"
              name="terms"
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <label htmlFor="terms" className="text-sm text-foreground">
              I agree to the terms and conditions
            </label>
          </div>

          {/* Q3g: Submit button */}
          <button
            type="submit"
            className="rounded-lg bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            Publish Blog
          </button>
        </form>

        {/* Display submission info */}
        {lastSubmission && (
          <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold text-foreground">
              Last Submission (Check Console for Logs)
            </h2>
            <p className="text-sm text-muted-foreground">
              Total submissions: <span className="font-medium text-foreground">{submissionCount}</span>
            </p>
            <pre className="mt-4 overflow-x-auto rounded-lg bg-muted p-4 text-xs text-foreground">
              {JSON.stringify(lastSubmission, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}
