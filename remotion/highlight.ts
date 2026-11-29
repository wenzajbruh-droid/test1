import { createHighlighterCoreSync } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import ts from 'shiki/langs/typescript.mjs';
import githubDark from 'shiki/themes/github-dark.mjs';

const highlighter = createHighlighterCoreSync({
  themes: [githubDark],
  langs: [ts],
  engine: createJavaScriptRegexEngine(),
});

export function highlightCode(code: string, lang: string, theme: string) {
  return highlighter.codeToTokens(code, { lang, theme }).tokens;
}
