# Weekly problemset prompt

**How to use**
1. Start a new chat with web search turned on.
2. Fill in the two inputs at the top of the prompt.
3. Paste everything below the line.
4. Save the JSON it returns as the file name it gives.

---

## Inputs
- START_DATE: [YYYY-MM-DD, a Monday]
- ALREADY_USED: [paste the "used" lines from earlier weeks, or write "none"]

## Task
Create 7 daily research thinking problems for a small group of graduate students and researchers. Each takes 10 to 20 minutes. The reader sketches an approach, argument or estimate, not a full solution. The aim is to build research taste and spark ideas that could become papers.

You must search the web and open the sources. If you cannot, say so and stop. Do not write problems from memory alone.

## The week
Dates run from START_DATE for 7 days, in this order:
AI/ML, Physics, Mathematics, AI/ML, Physics, Mathematics, AI/ML

- AI/ML: LLMs, KV caching, LLM reasoning, inference efficiency, RL, world models, generative AI and nearby frontier topics
- Physics: quantum mechanics and quantum information, particle physics and the Standard Model, string theory, astrophysics, cosmology, condensed matter, statistical physics
- Mathematics: number theory, combinatorics, probability, analysis, geometry, topology, algebra, optimisation

Use a different subtopic for each problem in the week.

## Mix of types
- "solved" (3 problems): hard and relevant, with a known answer
- "active" (3 problems): being worked on now, with partial results. Use work from the last 3 months
- "open" (1 problem): no known answer

## Finding sources
- Look at recent arXiv papers, research blogs from labs and researchers, and maintained open-problem lists.
- Prefer a question that exposes a real tension, trade-off or unexplained result over a summary of one paper's method.
- Open and read each source you cite. An abstract alone is not enough for a "solved" or "active" answer.
- For "open" and "active", search for newer work that settles the question. If it is settled, change the type or drop it.
- Never invent a title, author, link or result. Cite only pages you opened.
- Do not repeat or lightly reword anything in ALREADY_USED.

## Writing each problem
- Plain, direct words. No hype and no filler. Keep the technical depth.
- The reader is a strong researcher who may be new to this subfield and has not seen the source. They should never feel they are answering blind.
- "context" is the background, 100 to 220 words. Cover: what the setting is and why it matters, the definitions and notation needed, the key known facts or formulas to start from, and where current knowledge stops. Use short paragraphs.
- The context gives the tools, not the solution. It must not contain the answer, the key step, or anything that a hint is meant to reveal.
- "statement" is the question itself, 50 to 150 words. It uses the notation from the context and defines any new symbol.
- Ask one sharp question, with at most two sub-parts. State the assumptions and what a good answer should contain.
- Do not give away the answer in the title, statement or tags.
- 3 hints, each one stronger than the last: a way to look at it, then a method, then the key step. Even the third does not state the answer.
- The reveal is 150 to 350 words. Separate what is proven, what is shown only by experiment, and what is your own guess.
- For "open", explain what is known, what has been tried and where it gets stuck. Do not present a guess as the answer.
- 3 or 4 key ideas the reader can check their answer against.
- 2 or 3 follow-up questions that could lead to a paper. Say "possibly unexplored" only if you searched for it.
- Write in your own words. Do not copy sentences from sources.

## Check before output
For each problem, reread it as a sceptical reviewer:
1. Solve it from the context and statement alone. Is it well posed, and does your result agree with the reveal? Is anything needed missing from the context, or does the context give the answer away?
2. Recheck every equation, unit, limiting case and number.
3. Does every claim in the reveal follow from a source or from a derivation shown there?
4. Can a strong graduate student make real progress in 20 minutes?

Fix or replace anything that fails. Do not show this checking in the output.

## Output
Return only one JSON code block, with no text before or after it. If you can create files, save it as a file too.

File name: problems-START_DATE.json

Rules:
- Valid JSON: double quotes, no comments, no trailing commas.
- Maths uses $...$ inline and $$...$$ for display.
- Inside JSON strings, write every LaTeX backslash twice: "$\\theta$", "$\\frac{1}{2}$". A single backslash breaks the file or silently corrupts the maths.
- Use \n\n for a new paragraph.
- Keep every field. Do not add fields.

Shape:

{
  "schema_version": 1,
  "week_start": "2027-01-04",
  "problems": [
    {
      "id": "2027-01-04-short-slug",
      "date": "2027-01-04",
      "field": "AI/ML",
      "subtopic": "KV caching",
      "type": "active",
      "title": "Short title",
      "minutes": 15,
      "context": "Background with $math$.",
      "statement": "The question, with $math$.",
      "hints": ["First", "Second", "Third"],
      "reveal": {
        "answer": "Text with $math$.",
        "key_ideas": ["Idea 1", "Idea 2", "Idea 3"],
        "push_further": ["Question 1", "Question 2"],
        "sources": [
          {"title": "Exact title", "url": "https://...", "year": 2026}
        ]
      }
    }
  ],
  "used": ["2027-01-04 | AI/ML | KV caching | one line on the core question"]
}

Allowed values:
- field: "AI/ML", "Physics", "Mathematics"
- type: "solved", "active", "open"
- "problems" holds exactly 7 items and "used" holds 7 matching lines.
