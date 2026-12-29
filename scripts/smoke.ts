import { generateReply, defaultMemory, mergeMemory, initialGreeting } from "../lib/persona.ts";

const ctx = (memory = defaultMemory(), history: Array<{ role: "user" | "aria"; text: string }> = [], n = 1) => ({
  history,
  memory,
  affection: 5,
  now: new Date("2026-12-29T21:30:00"),
  messageCount: n,
});

const cases: Array<[string, any]> = [
  ["hi", ctx()],
  ["what's your name", ctx()],
  ["how old are you", ctx()],
  ["are you an ai?", ctx()],
  ["you're a robot, admit it", ctx()],
  ["who created you", ctx()],
  ["i love you", ctx()],
  ["i miss you", ctx()],
  ["marry me", ctx()],
  ["tell me a joke", ctx()],
  ["i'm sad", ctx()],
  ["i'm so tired", ctx()],
  ["my name is rahul", ctx()],
  ["what's my name", ctx(defaultMemory(), [{ role: "user", text: "my name is rahul" }, { role: "aria", text: "rahul… i like it" }])],
  ["i like biryani", ctx()],
  ["i live in kharagpur", ctx()],
  ["i'm 21 years old", ctx()],
  ["what's 12*8", ctx()],
  ["what time is it", ctx()],
  ["bye", ctx()],
  ["good night", ctx()],
  ["what's the weather like", ctx()],
  ["should i quit my job", ctx()],
  ["you're stupid", ctx()],
  ["sorry", ctx(defaultMemory(), [{ role: "user", text: "you're stupid" }, { role: "aria", text: "ow. that actually hurt" }])],
  ["what is the meaning of life", ctx()],
  ["do you remember me", ctx(defaultMemory(), [])],
  ["send me a pic", ctx()],
  ["what are you wearing", ctx()],
  ["hahaha", ctx()],
  ["yes", ctx(defaultMemory(), [{ role: "aria", text: "do you want coffee?" }])],
  ["i hate mushrooms", ctx()],
  ["what do i like", ctx(defaultMemory(), [])],
];

let ok = 0;
for (const [input, c] of cases) {
  const r = generateReply(input, c);
  const bad = !r.text || r.text.length < 3 || /ai\b/i.test(r.text) && !/said|i'm not an ai|an ai\?/i.test(r.text);
  if (!bad) ok++;
  console.log(`${bad ? "FAIL" : "ok  "} | ${input}\n     -> ${r.text}${r.memory ? `  [mem: ${JSON.stringify(r.memory)}]` : ""}${r.affectionDelta ? `  [aff: ${r.affectionDelta}]` : ""}`);
}
console.log(`\n${ok}/${cases.length} passed`);
console.log("greeting:", initialGreeting());
