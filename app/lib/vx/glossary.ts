/** Plain-language meanings for the words this demo uses. Kept short and limited to what the demo actually shows. */
export const GLOSSARY: { term: string; meaning: string }[] = [
  { term: 'MCP server', meaning: 'A way for Snowflake to hand tools to Claude. In this demo Claude is given one tool: either run SQL, or ask an agent.' },
  { term: 'Raw SQL', meaning: 'Claude writes its own SQL against the tables as they are stored, with no written rules about what the columns mean.' },
  { term: 'Semantic view', meaning: 'A written description of the business data: names, definitions and rules, such as “exclude test accounts”. The agent reads it to write correct SQL.' },
  { term: 'Cortex Agent', meaning: 'A Snowflake agent that answers questions by using the semantic views (and, for VERA, a set of documents).' },
  { term: 'VERA', meaning: 'The name we gave the agent that reads both the semantic views and ten help articles.' },
  { term: 'AI Functions', meaning: 'SQL functions that call a language model on each row, for example AI_EXTRACT (pull facts out of text) and AI_CLASSIFY (choose a label).' },
  { term: 'Dynamic Table', meaning: 'A table that Snowflake keeps up to date from a query you write.' },
  { term: 'Cortex Search', meaning: 'Search that matches on meaning as well as words, with filters, built in one SQL statement.' },
  { term: 'Backtest', meaning: 'Testing a forecast on months it was not shown, then comparing with what really happened.' },
  { term: '90% range', meaning: 'The band the forecast says the real number should fall inside about nine times out of ten.' },
  { term: 'Known answer', meaning: 'The correct number, computed when the data was generated. It is kept where the model cannot read it.' },
];
