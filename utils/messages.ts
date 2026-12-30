import type { UIMessage } from "ai";

/**
 * Plain text message shape shared by the chat UI and the API routes.
 */
export type Message = {
  id: string;
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: { name: string; args: Record<string, any>; id?: string }[];
};

/** Flattens an AI SDK message, which stores its text in parts. */
export function fromUIMessage(message: UIMessage): Message {
  return {
    id: message.id,
    role: message.role,
    content: message.parts
      .map((part) => (part.type === "text" ? part.text : ""))
      .join(""),
  };
}

export function toUIMessage(message: {
  id: string;
  role: UIMessage["role"];
  content: string;
}): UIMessage {
  return {
    id: message.id,
    role: message.role,
    parts: [{ type: "text", text: message.content }],
  };
}
