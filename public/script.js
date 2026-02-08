// ============================================================
// Part II: JavaScript
// ============================================================

// Part II, Q1: Arrow function for validation
const validateForm = (content, termsChecked) => {
  // Q1a: Verify blog content is more than 25 characters
  if (content.length <= 25) {
    alert("Blog content should be more than 25 characters");
    return false;
  }
  // Q1b: Verify terms and conditions checkbox is checked
  if (!termsChecked) {
    alert("You must agree to the terms and conditions");
    return false;
  }
  return true;
};

// Part II, Q5: Closure to track submission count
const createSubmissionCounter = () => {
  let count = 0;
  return () => {
    count++;
    return count;
  };
};

const submissionCounter = createSubmissionCounter();

// Form submission handler
const blogForm = document.getElementById("blogForm");

blogForm.addEventListener("submit", (e) => {
  e.preventDefault();

  // Get form values
  const title = document.getElementById("title").value;
  const author = document.getElementById("author").value;
  const email = document.getElementById("email").value;
  const content = document.getElementById("content").value;
  const category = document.getElementById("category").value;
  const terms = document.getElementById("terms").checked;

  // Part II, Q1: Validate using arrow function
  if (!validateForm(content, terms)) {
    return;
  }

  // Part II, Q2: Convert form data to JSON string and log in console
  const formObject = { title, author, email, content, category, terms };
  const jsonString = JSON.stringify(formObject);
  console.log("Form data as JSON string:", jsonString);

  // Parse the JSON string back to an object
  const parsedObject = JSON.parse(jsonString);

  // Part II, Q3: Object destructuring to extract title and email
  const { title: extractedTitle, email: extractedEmail } = parsedObject;
  console.log("Destructured title:", extractedTitle);
  console.log("Destructured email:", extractedEmail);

  // Part II, Q4: Spread operator to add submissionDate with current date/time
  const updatedObject = {
    ...parsedObject,
    submissionDate: new Date().toISOString(),
  };
  console.log("Updated object with submissionDate:", updatedObject);

  // Part II, Q5: Closure tracks how many times form has been successfully submitted
  const count = submissionCounter();
  console.log("Form submission count:", count);

  // Display output on the page
  const outputDiv = document.getElementById("output");
  const submissionCountSpan = document.getElementById("submissionCount");
  const outputJson = document.getElementById("outputJson");

  outputDiv.style.display = "block";
  submissionCountSpan.textContent = count;
  outputJson.textContent = JSON.stringify(updatedObject, null, 2);
});
