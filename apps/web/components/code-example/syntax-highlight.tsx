import type React from 'react';

import type { TabKey } from './types';

export function highlightSyntax(
  line: string,
  type: TabKey,
): React.ReactNode | string {
  if (type === 'response') {
    return highlightJson(line);
  }
  if (type === 'python') {
    return highlightPython(line);
  }
  if (type === 'go') {
    return highlightGo(line);
  }
  return highlightCode(line);
}

function highlightJson(line: string): React.ReactNode[] | string {
  const tokens: React.ReactNode[] = [];
  const regex = /("(?:[^"\\]|\\.)*")(\s*:\s*)?|(\d+)|([^"0-9]+)/g;
  let match;
  let i = 0;

  while ((match = regex.exec(line)) !== null) {
    const [, quoted, colon, num, text] = match;

    if (quoted && colon) {
      tokens.push(
        <span key={i++} className="text-primary">
          {quoted}
        </span>,
      );
      tokens.push(<span key={i++}>{colon}</span>);
    } else if (quoted) {
      tokens.push(
        <span key={i++} className="text-emerald-400">
          {quoted}
        </span>,
      );
    } else if (num) {
      tokens.push(
        <span key={i++} className="text-amber-400">
          {num}
        </span>,
      );
    } else if (text) {
      tokens.push(<span key={i++}>{text}</span>);
    }
  }

  return tokens.length > 0 ? tokens : line;
}

function highlightPython(line: string): React.ReactNode[] {
  const highlighted = line
    .replace(/\b(from|import|print)\b/g, '<keyword>$1</keyword>')
    .replace(/(\"[^\"]*\")|(\'[^\']*\')/g, '<string>$1$2</string>');

  return parseHighlighted(highlighted);
}

function highlightGo(line: string): React.ReactNode[] {
  const highlighted = line
    .replace(
      /\b(package|import|func|main|context|fmt|log|err|if|nil)\b/g,
      '<keyword>$1</keyword>',
    )
    .replace(/(\"[^\"]*\")/g, '<string>$1</string>');

  return parseHighlighted(highlighted);
}

function highlightCode(line: string): React.ReactNode[] {
  const highlighted = line
    .replace(
      /(curl|const|await|fetch|import|readFileSync|console)/g,
      '<keyword>$1</keyword>',
    )
    .replace(
      /('https?:\/\/[^']+')|(\"https?:\/\/[^\"]+\")/g,
      '<string>$1$2</string>',
    )
    .replace(/('Bearer [^']+')|(\"Bearer [^\"]+\")/g, '<string>$1$2</string>')
    .replace(
      /('Content-Type[^']+')|(\"Content-Type[^\"]+\")/g,
      '<string>$1$2</string>',
    )
    .replace(
      /('Authorization[^']+')|(\"Authorization[^\"]+\")/g,
      '<string>$1$2</string>',
    )
    .replace(/('POST')|(\"POST\")/g, '<string>$1$2</string>')
    .replace(/(\"@parsume\/sdk\")|(\"resume\.pdf\")/g, '<string>$1$2</string>')
    .replace(/(\"fs\")/g, '<string>$1</string>');

  return parseHighlighted(highlighted);
}

function parseHighlighted(highlighted: string): React.ReactNode[] {
  return highlighted
    .split(/(<keyword>|<\/keyword>|<string>|<\/string>)/)
    .map((part, i) => {
      if (
        part === '<keyword>' ||
        part === '</keyword>' ||
        part === '<string>' ||
        part === '</string>'
      )
        return null;
      const prevPart = highlighted.split(
        /(<keyword>|<\/keyword>|<string>|<\/string>)/,
      )[i - 1];
      if (prevPart === '<keyword>') {
        return (
          <span key={i} className="text-primary">
            {part}
          </span>
        );
      }
      if (prevPart === '<string>') {
        return (
          <span key={i} className="text-emerald-400">
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
}
