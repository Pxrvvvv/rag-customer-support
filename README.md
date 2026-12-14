# Customer support with n8n, Gemini and Supabase

I built this workflow to answer customer questions using a company's own support documents. I wanted to see which passages Gemini used and give a person a way to review the reply before it goes out.

[Open the 22-node workflow](workflow.json) · [See the JavaScript tests](test.cjs)

## What happens when someone asks about an order?

> My order hasn't arrived. How long does standard delivery take?

The form collects the customer's name, email, order ID and complaint. After a basic format check, Gemini classifies the message. Only the valid support category continues. Spam, gibberish and unclassified messages stop there.

Supabase returns up to three passages related to the question. I number them so Gemini can cite them in its answer. JavaScript checks that the numbers exist and uses the lowest score among the cited passages as a reason to ask for help when the evidence is weak. A valid citation number alone can't prove that the answer is correct.

## How the current workflow routes a reply

```mermaid
flowchart TD
  A[Valid support request] --> B[Retrieve passages and draft a reply]
  B --> C[Check citations and calculate confidence]
  C --> D{First cited score at least 0.75?}
  D -->|Yes| E[Send through Gmail]
  D -->|No| F{Reviewer approves?}
  F -->|Yes| E
  F -->|No| G[Ask the team in Slack]
  G --> H[Log in Google Sheets]
  E --> H
```

**Known issue before live use.** The scoring code flags sensitive complaints, missing evidence and weak matches for human review. The actual `Auto reply?` node only looks at `citations[0].score`. For example, scores of 0.90 and 0.40 trigger a review recommendation, but the first score can still send the email automatically. An empty citation list can also break that expression.

Before connecting a real inbox, change the IF node to allow only `decision === "AUTO_REPLY"` and make the review email handle empty citations. The export here keeps the original routing for inspection.

## Try it locally

Run `node test.cjs` with Node.js in this folder. The six sample cases exercise the three JavaScript nodes using mock inputs, including repeated citations, a refund and mixed scores. They don't run n8n or send messages.

## Set up a test workflow

1. Import [workflow.json](workflow.json) into n8n and leave it inactive. Connect Gemini for chat and embeddings, Supabase, Gmail, Slack and Google Sheets.
2. Supply your own knowledge base in the Supabase `documents` table with compatible embeddings and a `match_documents` search function. This export handles retrieval only.
3. Select a test spreadsheet and its `execution logs` tab. Match the exported headers exactly, including `ordr_id`. Set a test Slack channel and replace `reviewer@example.invalid` in both email nodes.
4. Check the routing issue above. Use your own test address on the form. Try a delivery question, then a refund request, and inspect which branch runs.
