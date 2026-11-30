import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

const MealEstimate = z.object({
  items: z.array(
    z.object({
      name: z.string(),
      portion: z.string(),
      calories: z.number(),
      protein_g: z.number(),
      carbs_g: z.number(),
      fat_g: z.number(),
    }),
  ),
  confidence: z.enum(["low", "medium", "high"]),
  note: z.string(),
});
export type MealEstimate = z.infer<typeof MealEstimate> & { source: "claude" | "demo" };

const SYSTEM = `You estimate the nutrition of a meal from a photo for an Indian health-tracking app.
Identify each distinct food on the plate, name it the way an Indian user would (e.g. "2 phulka", "dal tadka", "paneer bhurji"),
estimate the visible portion, and give calories and macros for that portion. Use typical Indian home-cooking recipes.
If the photo is not food, return an empty items list and say so in note. Keep note to one short sentence.`;

export function aiEnabled() {
  return !!process.env.ANTHROPIC_API_KEY;
}

export async function estimateMeal(base64: string, mediaType: "image/jpeg" | "image/png" | "image/webp"): Promise<MealEstimate> {
  if (!aiEnabled()) return demoEstimate(base64.length);

  const client = new Anthropic();
  try {
    const response = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "low", format: zodOutputFormat(MealEstimate) },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
            { type: "text", text: "Estimate this meal." },
          ],
        },
      ],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return { items: [], confidence: "low", note: "Couldn't read this photo. Add the meal manually.", source: "claude" };
    }
    return { ...response.parsed_output, source: "claude" };
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return { items: [], confidence: "low", note: "The calorie AI is busy. Try again in a minute.", source: "claude" };
    }
    if (err instanceof Anthropic.APIError) {
      console.error(`Claude API error ${err.status}:`, err.message);
      return { items: [], confidence: "low", note: "The calorie AI is unavailable right now. Add the meal manually.", source: "claude" };
    }
    throw err;
  }
}

// Without an API key, return a plausible Indian plate so the flow can be demonstrated.
function demoEstimate(seed: number): MealEstimate {
  const plates = [
    [["Paneer bhurji", "150 g", 290, 18, 6, 21], ["2 phulka", "2 pieces", 170, 6, 34, 1], ["Cucumber raita", "1 katori", 60, 3, 5, 3]],
    [["Dal tadka", "1 katori", 180, 9, 24, 5], ["Jeera rice", "1 cup", 210, 4, 42, 3], ["Bhindi sabzi", "1 katori", 120, 3, 12, 7]],
    [["Masala oats", "1 bowl", 240, 8, 38, 6], ["Boiled egg", "2 eggs", 140, 12, 1, 10]],
    [["Rajma", "1 katori", 210, 11, 32, 4], ["Steamed rice", "1 cup", 200, 4, 44, 0], ["Salad", "1 plate", 35, 1, 7, 0]],
  ] as const;
  const plate = plates[seed % plates.length];
  return {
    items: plate.map(([name, portion, calories, protein_g, carbs_g, fat_g]) => ({ name, portion, calories, protein_g, carbs_g, fat_g })),
    confidence: "medium",
    note: "Demo estimate. Add an ANTHROPIC_API_KEY to read real photos.",
    source: "demo",
  };
}
