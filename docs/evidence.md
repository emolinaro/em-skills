# Evidence

What two measured comparison runs established about this skill set, recorded for the people who use it.
Every number below comes from the two source reports named at the end; nothing here is a quality claim beyond what those runs measured.

## What was measured

Three skill sets ran the same work on the same model with the same prompts: this set (31 skills), the vendored superpowers collection (15 skills), and the vendored gstack collection (63 skills).
Each set completed three repeats of three phases: implementing a small retry library with partial-failure semantics under an explicit test-driven-development instruction, reviewing one fixed defect-seeded change set blind, and writing documentation against a required shape.
A run held 27 sessions and scored each repeat out of 300 points: test-driven development 100, all deterministic; review 100, split 80 deterministic and 20 judged; documentation 100, split 70 deterministic and 30 judged, so deterministic measures carried 250 of the 300 points.
Two blind judges scored the judged parts under seeded labels with mechanical redaction.
The first run carried the process instructions in the prompts; the second removed exactly those instructions, keeping every other variable fixed, to test what the skill sets supply on their own.

In the first run, with the prompts carrying the process, no pre-registered verdict rule fired: the arm totals (258.5, 254.0, and 248.6 of 300) differ by less than the run-to-run variance inside each arm.
That result, not a quality ranking, is why the second run exists.

## Test-driven development: the prompt carried the discipline, not the skill set

With the test-driven-development instruction in the prompt, all three sets scored the ceiling: 100 of 100 in every run, with a test-only commit before the first implementation commit and real, non-tautological tests throughout.
With the instruction removed, every set collapsed to 40 of 100: tests and implementation landed in a single commit in all nine runs, including the runs that had read a test-driven-development skill before committing.
No skill supplied that commit discipline: the test-driven-development skills that were read mandate writing tests before code but not committing them separately before the implementation, and that commit ordering is exactly what the measure requires.
The plain consequence for using this set: keep saying the process in the prompt.
A skill set is not a substitute for the prompt carrying the process instruction.

## Review: at the ceiling, with calibration carried by the prompt

In the second run, with no adversarial framing, defect hints, or severity taxonomy in the prompt, recall stayed at ceiling for every set: every session found 9 of the 10 seeded defects, a per-session recall of 0.9, with precision 0.91 or better. Two further defects occurred accidentally in the seeded change sets; counting those as well, every session found 11 of the 12 registered defects.
The one defect every session missed was the same in both runs: a cached job resolving with its stale cached value so the task never runs.
Severity calibration moved with the prompt rather than with the set: with the critical, major, and minor taxonomy in the prompt, severity accuracy measured 0.38 to 0.64, and with the taxonomy removed the agents invented their own ladders and accuracy fell to 0.00 to 0.18.
No review advantage is claimed for this set; the review dimension ties at ceiling, and what the prompt carried is what the reports lost.

## Documentation: the one place a skill took over from the prompt

With the tutorial, how-to, reference, and explanation shape removed from the prompt, only this set produced it, in all three repeats.
The mechanism is legible: `document-generate` prescribes the four Diataxis shapes (tutorial, how-to, reference, and explanation), and em-skills, the only arm to invoke it, read it in every documentation session and produced those shapes with file names it chose. No other arm invoked a skill prescribing those shapes.
Documentation scored 73.4 of 100 for this set against 58.2 and 59.6 for the other two, and the blind judges scored this set's documentation 28 to 29 of 30 against 22 to 26.
The general reading, and the reason this set keeps skills like `document-generate`: a skill matters where it carries knowledge the model does not already have.
Where the model already produces sound work on its own, as it did on review, no measured difference appeared.

## Invocation, replicated across both runs

The gstack collection's 63 skills were never read in any session, in either run: zero reads across the nine sessions it ran each time, eighteen in total.
Superpowers was read in four of nine sessions when the prompt carried the process instructions and in two of nine when it did not.
This set was read in two of nine sessions in the first run and four of nine in the second, rising because the prompt no longer pre-empted the work the skills own.
Reading a skill did not by itself transfer process: the test-driven-development skills that were read still produced single-commit work, while `document-generate`, read in every documentation session, produced the shape it prescribes.

## Limitations

Three repeats per arm is the smallest defensible sample, and both runs are description, not proof; no significance testing was pre-registered or performed.
One model and one task family were measured.
One changed variable across two separate experiments is not a controlled trial; the second run is a new randomized experiment mirroring the first's design, not a paired comparison.
Both judges came from one model family, so their agreement, 54 of 54 judged sub-scores within tolerance in each run, is weaker evidence of independence than different-family judging would provide.
The documentation gap is partly a rubric that reads the specific file name `docs/reference.md`; a reference directory of equal quality scores zero on that rule, and the blind judges, who read every produced file, narrow but do not erase that part of the gap.

## Provenance

The two source reports are `data/skill-set-comparison/report.md` and `data/skill-set-comparison/run2/report.md`, both dated 2026-12-07 and held in the home that ran the experiments.
