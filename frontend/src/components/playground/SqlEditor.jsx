import { lazy, Suspense, useEffect, useRef } from 'react';

const MonacoEditor = lazy(() => import('@monaco-editor/react'));

function EditorFallback({ height }) {
  return (
    <div
      style={{ height }}
      className="rounded-lg border border-slate-800 bg-[#1e1e1e] flex items-center justify-center text-xs text-slate-400 font-mono"
    >
      Loading SQL editor...
    </div>
  );
}

export default function SqlEditor({
  value,
  onChange,
  onRun,
  height = '240px',
  readOnly = false,
}) {
  const onRunRef = useRef(onRun);

  useEffect(() => {
    onRunRef.current = onRun;
  }, [onRun]);

  const handleEditorMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (onRunRef.current) {
        onRunRef.current();
      }
    });
  };

  return (
    <div className="rounded-lg overflow-hidden border border-slate-800 bg-[#1e1e1e]">
      <Suspense fallback={<EditorFallback height={height} />}>
        <MonacoEditor
          height={height}
          defaultLanguage="sql"
          theme="vs-dark"
          value={value}
          onChange={(val) => onChange(val ?? '')}
          onMount={handleEditorMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
            padding: { top: 12, bottom: 12 },
            readOnly,
          }}
        />
      </Suspense>
    </div>
  );
}
