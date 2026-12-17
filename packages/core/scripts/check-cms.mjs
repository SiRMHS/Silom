// Asserts for the parsers that turn cms-core page fields back into the site's shapes (npm run check -w @rahyad/core).
import assert from "node:assert/strict";
import { htmlSections, textFaqs, lines, isVideo } from "../src/cms.ts";

assert.deepEqual(htmlSections("<p></p>"), []);
assert.deepEqual(htmlSections("<h2>چالش</h2><p>a</p><p>b</p><h2>نتیجه</h2><p></p>"), [
  { h: "چالش", p: "<p>a</p><p>b</p>" },
  { h: "نتیجه", p: "" },
]);
assert.deepEqual(htmlSections("<p>intro</p><h2>A &amp; B</h2><p>x</p>"), [
  { h: "", p: "<p>intro</p>" },
  { h: "A & B", p: "<p>x</p>" },
]);
assert.deepEqual(textFaqs("Q1\nA1\nmore\n\n\nQ2\nA2\n\nquestion without answer"), [
  { q: "Q1", a: "A1\nmore" },
  { q: "Q2", a: "A2" },
]);
assert.deepEqual(lines(" a \n\nb\n"), ["a", "b"]);
assert.equal(isVideo("/uploads/x.MP4"), true);
assert.equal(isVideo("/uploads/x.gif"), false);
console.log("cms parsers ok");
