# PROMPT - TASK-101-1: Enquiry Form
Copy Paste Karo, Apne Man Se Mat Badlo.

Role: Builder Agent. System prompt padho: 04-prompts/system/system-builder.md

Context:
- Story: 02-product/stories/STORY-101-enquiry-capture.md
- Skill: 05-skills/skill-enquiry/SKILL.md
- Data Model: 03-architecture/data-model-epic01.md
- Guardrails: 08-guardrails/guardrails-epic01.md

Branch: feature/STORY-101-enquiry - Isi Branch se kaam shuru karo, nayi Branch mat banao.

Task:
- Sirf Enquiry Form UI + POST /api/enquiries + GET /api/enquiries banao.
- Duplicate Check is task me mat banao.

Constraints:
- FDR ke bahar ka feature mat banao.
- Dummy data mat dalo.
- Mobile 10 digit validation lagao.
- Follow-up Date ka rule is task me mat banao, wo agle task me hai.

Acceptance:
- Eval: 09-evals/epic01/golden-tests-STORY-101.md ke Test 4 pass hona chahiye.
- Form me saare fields dikhe, sahi data par save ho.

Output:
1. Files Changed list
2. Kya banaya - 5 lines me
3. Eval Result - Pass / Fail table
