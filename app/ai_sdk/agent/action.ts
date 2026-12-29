"use server";

import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { tool } from "@langchain/core/tools";
import { TavilySearch } from "@langchain/tavily";
import {
  AgentExecutor,
  createToolCallingAgent,
} from "@langchain/classic/agents";
import { createStreamableValue } from "@ai-sdk/rsc";

export async function runAgent(input: string) {
  "use server";

  const stream = createStreamableValue();
  (async () => {
    const search = new TavilySearch({ maxResults: 1 });
    // AgentExecutor only accepts text from tools, and TavilySearch returns an object.
    const tools = [
      tool(async (query) => JSON.stringify(await search.invoke(query)), {
        name: search.name,
        description: search.description,
        schema: search.schema,
      }),
    ];
    // Replaces the public "hwchase17/openai-tools-agent" hub prompt, following the example in the LangChain docs.
    // LangSmith no longer pulls public prompts by default, as they are untrusted.
    const prompt = ChatPromptTemplate.fromMessages([
      ["system", "You are a helpful assistant"],
      ["placeholder", "{chat_history}"],
      ["human", "{input}"],
      ["placeholder", "{agent_scratchpad}"],
    ]);

    const llm = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0 });

    const agent = createToolCallingAgent({
      llm,
      tools,
      prompt,
    });

    const agentExecutor = new AgentExecutor({ agent, tools });

    const streamingEvents = agentExecutor.streamEvents(
      { input },
      { version: "v2" },
    );

    for await (const item of streamingEvents) {
      stream.update(JSON.parse(JSON.stringify(item, null, 2)));
    }

    stream.done();
  })();

  return { streamData: stream.value };
}
