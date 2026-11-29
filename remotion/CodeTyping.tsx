import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { useMemo } from 'react';
import { highlightCode } from './highlight';

const DEFAULT_CODE = `const greet = (name: string) => {\n  console.log(\`Hello, \${name}!\`);\n};\n\ngreet('World');`;
const LANG = 'typescript';
const THEME = 'github-dark';

export const CodeTyping: React.FC<{ code?: string }> = ({ code = DEFAULT_CODE }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const tokens = useMemo(() => highlightCode(code, LANG, THEME), [code]);

  const totalChars = code.length;
  const charsPerFrame = totalChars / (4 * fps);
  const visibleChars = Math.min(totalChars, Math.floor(frame * charsPerFrame));

  let remaining = visibleChars;
  const rendered = tokens.map((line, lineIdx) =>
    line.map((token, tokIdx) => {
      if (remaining <= 0) return null;
      const text = token.content.slice(0, remaining);
      remaining -= text.length;
      return (
        <span key={`${lineIdx}-${tokIdx}`} style={{ color: token.color }}>
          {text}
        </span>
      );
    })
  );

  const cursorVisible = Math.floor((frame / fps) * 2) % 2 === 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0d1117', padding: 80, fontFamily: 'monospace' }}>
      <div style={{ fontSize: 32, lineHeight: 1.5, color: '#c9d1d9', whiteSpace: 'pre-wrap' }}>
        {rendered}
        <span style={{ opacity: cursorVisible ? 1 : 0, backgroundColor: '#58a6ff', color: '#0d1117' }}>
          {' '}
        </span>
      </div>
    </AbsoluteFill>
  );
};
