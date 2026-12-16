// Public skills only: never add private concepts or design documents here.
const approachStages = [
  {
    id: 'brief', label: 'Brief', color: '#a84e3d',
    title: 'Creative framing & research',
    description: 'Clarifies the needs behind a brief and researches the market to identify relevant creative opportunities. Connects the intended audience, artistic ambition and production constraints to give concept development a clear foundation.',
    groups: [
      { label: 'Understanding', skills: ['Targeted questions', 'Client objectives', 'Reframing the brief'] },
      { label: 'Investigation', skills: ['Market research', 'Audience insights', 'Creative opportunities'] },
      { label: 'Project framing', skills: ['Creative ambition', 'Scope definition', 'Budget constraints'] }
    ]
  },
  {
    id: 'pitch', label: 'Pitch', color: '#896326',
    title: 'Concept development & pitching',
    description: 'Creates tailored game concepts and pitch decks, bringing together the player experience, creative identity and scope. Draws on knowledge to advise on positioning and suitable monetisation formats as part of the game’s design.',
    groups: [
      { label: 'Creative vision', skills: ['Artistic intent', 'Visual exploration', 'Narrative identity'] },
      { label: 'Concept development', skills: ['Game concepts', 'Pitch decks', 'Team & scope'] },
      { label: 'Positioning', skills: ['Target audience', 'Market fit', 'Monetisation formats'] }
    ]
  },
  {
    id: 'design', label: 'Design', color: '#77549a',
    title: 'Game & experience design',
    description: 'Defines the creative direction, gameplay systems and player experience, acting as the design reference throughout development. Makes design decisions and translates them into actionable documentation, both as a design lead and as a contributor within an established creative vision.',
    groups: [
      { label: 'Game systems', skills: ['Core gameplay', 'Progression', 'Economy design'] },
      { label: 'Creative direction', skills: ['Narrative design', 'Art direction', 'Vision coherence'] },
      { label: 'Player experience', skills: ['UX design', 'FTUE / Onboarding', 'Feedback design'] }
    ]
  },
  {
    id: 'production', label: 'Production', color: '#317771',
    title: 'Design direction & hands-on production',
    description: 'Contributes directly through level design, environment building, set dressing and QA. Maintains design documentation and makes practical decisions about scope, priorities and changes, keeping the playable experience aligned with its creative vision.',
    groups: [
      { label: 'World building', skills: ['Level design', 'Environment building', 'Set dressing'] },
      { label: 'Design continuity', skills: ['GDD updates', 'Vision alignment', 'UX adjustments'] },
      { label: 'Arbitration', skills: ['Scope & cuts', 'QA / Polish', 'Changing priorities'] }
    ]
  },
  {
    id: 'playtests', label: 'Playtests', color: '#446c9c',
    title: 'Player evaluation & iteration',
    description: 'Uses target-audience playtests, player observations and KPIs to evaluate the experience. Combines this evidence with an informed understanding of the medium to identify friction, question design assumptions and prioritise improvements.',
    groups: [
      { label: 'Player understanding', skills: ['Targeted playtests', 'Behaviour analysis', 'Friction analysis'] },
      { label: 'Design judgement', skills: ['KPI interpretation', 'Informed intuition', 'Critical thinking'] },
      { label: 'Iteration', skills: ['Design priorities', 'Gameplay adjustments', 'Feedback refinement'] }
    ]
  },
  {
    id: 'liveops', label: 'LiveOps', color: '#587538',
    title: 'Post-launch design & evolution',
    description: 'Plans launch scope and content roadmaps around the project’s resources. Proposes design updates and the gradual integration of monetisation, using player feedback and available KPIs to guide how the experience evolves.',
    groups: [
      { label: 'Launch planning', skills: ['Launch scope', 'Budget constraints', 'Content roadmaps'] },
      { label: 'Game evolution', skills: ['Content updates', 'Gradual monetisation', 'Experience refinement'] },
      { label: 'Design decisions', skills: ['KPI analysis', 'Player feedback', 'Update priorities'] }
    ]
  }
];
