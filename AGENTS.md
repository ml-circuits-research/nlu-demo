# Chat integration contract

- Use the semantic-goal circuit as the request. Preserve the original reading when a configured recovery strategy proposes another interpretation. Keep severe reader errors and evaluation data outside runtime knowledge.
- Submit an abstract goal and its observed context to the toolkit. Its symbolic ReAct loop selects a tool from declared effects and prerequisites, executes it, validates the returned SOP circuit and replans. Carry checked facts and unresolved roles across turns with source identity and scope.
- Bind semantic-goal keys and roles to the wanted fact. A tool qualifies through its own SOP capability, parameters and effects. To test discovery, install a fresh compatible provider with only its own contract and implementation. Leave the goal mapping, host, ranking policy and all other provider declarations untouched. An external intent-to-tool table or named fallback chain in SOP violates this requirement.
- Evaluate regular composition with templates disabled. If repeated measurements justify a composite capability, its SOP template may relate typed subgoals and intermediate values. The same ordinary planner chooses the providers. Test on new inputs, substitute providers and supply an existing intermediate fact to verify that the planner can skip redundant work.
- Keep domain algorithms inside reusable tools and concrete facts in sourced knowledge. Planning rules refer to schema structure. A small learned model may rank admissible actions. Neither a rule nor a learned score establishes an observation. The chat host handles input, loading, cancellation, rendering and trace display.
- Reject dispatch keyed to an entity, phrase, benchmark item or preferred provider, canned answers, host-selected fallback chains and saved executable plans in answer choices. When migrating an existing path, delete the replaced shortcut. Preserve the capability using the same public chat entry point in Node.
- During review, hold the goal fixed and change the available provider or intermediate observation. Check that the engine can change its next action and that the final answer remains supported. For broad quality claims, evaluate final replies over fresh, held-out conversations and report plausible alternatives and errors.

Consult the [functional specifications](docs/specifications.html) and the [inventory of remaining host decisions](ARCHITECTURE-AUDIT.md) when changing the turn controller.

## Language

Write code, identifiers, comments and developer notes in English. Maintain the WebMeet documentation in English and Romanian, with English as the default. Preserve original source data, language fixtures, and dictionary entries.

## Server-side jobs

Use pworker for all server-side model calls, including local generation, evaluation, OpenAI and Anthropic. Register jobs and record the model, purpose and run ID. Schedule GPU workloads through pworker. Keep the public browser-only demo independent.
