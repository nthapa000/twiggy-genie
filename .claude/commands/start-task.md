---
description: Start one task from PLAN.md, test first
argument-hint: <task id, such as C-02>
---
Start **$ARGUMENTS**.
1. Read the task in PLAN.md section 17, the section it names, and status.md. Check that every "Needs" is done. If not, say which one and stop.
2. Say in five lines or fewer: files you will touch, assumptions, and the simplest version that meets "Done when".
3. Write the failing tests first. Run them and see them fail.
4. Write the smallest code that passes. At most 3 tries on the same failure, then report.
5. Commit the sub-task. Tick it in PLAN.md, update status.md, and add new choices to decision.md.
6. Go on to the next task in the same gate.
