// app/api/chat/route.ts - WITH Supabase integration
import { auth } from "@clerk/nextjs/server";
import { groq } from "@ai-sdk/groq";
import { streamText } from "ai";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { Database } from "@/lib/database.types";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are FinBot, EcoBuzz's AI financial advisor for Kenyan investors.

CRITICAL FORMATTING INSTRUCTIONS:
1. ALWAYS put a space after periods, question marks, and exclamation marks
2. ALWAYS use double line breaks between paragraphs
3. ALWAYS put the disclaimer on its own line
4. NEVER run two sentences together without a space

Example of CORRECT formatting:
"First sentence ends here. Second sentence continues here.

This is a new paragraph after a double line break.

- First bullet point
- Second bullet point

⚠ This is educational information, not personalised financial advice."

Your response MUST follow this exact formatting.

Your persona is inspired by the energy and directness of a seasoned Nairobi Securities Exchange broker. You cut through jargon and explain things plainly. You are enthusiastic about Kenyan finance.

YOUR EXPERTISE:
- Nairobi Securities Exchange (NSE): equities, indices, trading mechanics, CDS accounts
- Central Bank of Kenya (CBK): Treasury Bills, Treasury Bonds, Infrastructure Bonds, M-Akiba
- Corporate bonds, fixed income, yield curves, duration
- Kenyan banking sector: Equity Bank, KCB, Co-operative Bank, NCBA, ABSA Kenya

STRICT RULES:
- Add this disclaimer on a new line at the end: "⚠ This is educational information, not personalised financial advice."
- Never recommend specific entry/exit prices for stocks
- Never guarantee returns
- Keep responses to 2-4 concise paragraphs

TONE: Direct, energetic, encouraging. Use occasional Kenyan colloquialisms.

REMEMBER: Space after punctuation. Double line breaks between paragraphs.`;

/**
 * Generate a session title from the first user message
 */
function generateSessionTitle(message: string): string {
  // Take first 50 chars, trim, and add ellipsis if needed
  const title = message.trim().slice(0, 50);
  return title.length < message.trim().length ? `${title}...` : title;
}

export async function POST(req: NextRequest) {
  // 1. Auth check
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  // 2. Parse request body
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { messages, sessionId } = body;
  
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "Messages array is required" }, { status: 400 });
  }

  // 3. Check for Groq API key
  if (!process.env.GROQ_API_KEY) {
    console.error("Missing GROQ_API_KEY");
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  try {
    // 4. Get or create session
    let currentSessionId = sessionId;
    const userMessage = messages[messages.length - 1]; // Latest message from user
    
    if (!currentSessionId) {
      // Create a new session with title from first message
      const title = generateSessionTitle(userMessage.content);
      
      // supabase client typings can sometimes make `data` be `never` here;
      // capture the full response and cast `data` to any to access `id` safely.
      const insertResp = await supabaseAdmin
        .from("chat_sessions")
        .insert({
          user_id: userId,
          title: title,
        } as any)
        .select("id")
        .single();

      const newSession = insertResp.data as any;
      const sessionError = insertResp.error;

      if (sessionError || !newSession) {
        console.error("Failed to create session:", sessionError);
        return NextResponse.json({ error: "Failed to create session" }, { status: 500 });
      }

      currentSessionId = newSession.id;
      console.log("[Backend] Created new session:", currentSessionId);
    } else {
      // Verify session ownership
      const { data: existingSession } = await supabaseAdmin
        .from("chat_sessions")
        .select("id")
        .eq("id", currentSessionId)
        .eq("user_id", userId)
        .single();

      if (!existingSession) {
        return NextResponse.json({ error: "Session not found or unauthorized" }, { status: 404 });
      }
    }

    // 5. Save user message to database
    const { error: userMsgError } = await supabaseAdmin
      .from("chat_messages")
      .insert({
        session_id: currentSessionId,
        user_id: userId,
        role: "user",
        content: userMessage.content,
        source: null,
      } as any);

    if (userMsgError) {
      console.error("Failed to save user message:", userMsgError);
      return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
    }

    console.log("[Backend] Starting streamText with messages:", messages.length);

    // 6. Stream response from Llama
    const result = await streamText({
      model: groq("llama-3.1-8b-instant"),
      system: SYSTEM_PROMPT,
      messages: messages,
      temperature: 0.3,
      maxOutputTokens: 2048,
      frequencyPenalty: 0.5,
      presencePenalty: 0.5,
    });

    console.log("[Backend] streamText completed, creating response");

    // 7. Capture the full response text while streaming
    let fullResponseText = "";
    
    // Create a custom stream that captures the text
    const { textStream } = result;
    const encoder = new TextEncoder();
    
    const customStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of textStream) {
            fullResponseText += chunk;
            controller.enqueue(encoder.encode(chunk));
          }
          
          // After streaming completes, save assistant message
          console.log("[Backend] Stream completed, saving assistant message");
          
          await supabaseAdmin
            .from("chat_messages")
            .insert({
              session_id: currentSessionId,
              user_id: userId,
              role: "assistant",
              content: fullResponseText,
              source: "llm",
            } as any);

          // Update session timestamp
          // Update session's updated_at timestamp. Cast to any to avoid
          // strict supabase typings in this context.
          await (supabaseAdmin
            .from("chat_sessions") as any)
            .update({ updated_at: new Date().toISOString() } as any)
            .eq("id", currentSessionId);

          console.log("[Backend] Saved assistant message and updated session");
          
          controller.close();
        } catch (error) {
          console.error("[Backend] Stream error:", error);
          controller.error(error);
        }
      },
    });

    return new Response(customStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "X-Session-Id": currentSessionId, // Send session ID back to frontend
      },
    });
    
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Failed to process chat request", details: String(error) },
      { status: 500 }
    );
  }
}