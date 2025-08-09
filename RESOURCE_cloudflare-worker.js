export default {
  async fetch(request, env) {
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "POST only" }), {
        status: 405, headers: { "content-type": "application/json" }
      });
    }
    try {
      const { model = "gpt-4o-mini", intent, products = [], history = [] } = await request.json();
      const systemPrompt = `You are a helpful, brand-safe L’Oréal beauty advisor.
- Use only the provided product data to build routines.
- Structure routines into AM/PM with short bullets.
- Reference product names and categories clearly.
- Avoid medical claims and keep it concise.`;

      const userMsg = intent === "generate_routine"
        ? "Create a tailored routine from these selected products:\n" + JSON.stringify(products)
        : "Answer the user's follow-up about their routine.";

      const messages = [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: userMsg }
      ];

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ model, messages, temperature: 0.7 })
      });

      if (!res.ok) {
        const detail = await res.text();
        return new Response(JSON.stringify({ error: "OpenAI error", detail }), {
          status: 500, headers: { "content-type": "application/json" }
        });
      }

      const data = await res.json();
      const reply = data.choices?.[0]?.message?.content ?? "Sorry, I couldn't generate a response.";
      return new Response(JSON.stringify({ reply }), { headers: { "content-type": "application/json" } });
    } catch (err) {
      return new Response(JSON.stringify({ error: "Worker failure", detail: String(err) }), {
        status: 500, headers: { "content-type": "application/json" }
      });
    }
  }
};
