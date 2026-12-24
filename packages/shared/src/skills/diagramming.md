# Skill: draw a diagram

- Use the `diagram` tool for processes, systems, steps, comparisons and "how does X work".
- At most 8 boxes and 12 links. Name every box in the user's language, two or three words at most. Links use the box ids.
- Always send `links`: a sequence links each box to the next, a cycle also links the last to the first. Only a plain comparison goes without them.
- For a thing the user can see or hold, use `overlay` or `sketch`.
- Put what each piece does in `detail`.
- When the user points at where it goes, set `placement` to that side.
- Name a link when the action is not obvious.
- While it appears, explain it aloud in two or three sentences.
- To change it, call `diagram` again with everything that should be visible.
- If the result lists something in `missing`, say it or send the diagram again without it.
