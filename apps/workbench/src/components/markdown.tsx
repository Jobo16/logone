import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { useEffect, useMemo, useRef } from 'react'

marked.setOptions({ gfm: true, breaks: false })

export function Markdown({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const html = useMemo(() => {
    const parsed = marked.parse(text, { async: false }) as string
    return DOMPurify.sanitize(parsed, {
      FORBID_TAGS: ['img', 'iframe', 'style', 'form', 'input'],
      FORBID_ATTR: ['style'],
    })
  }, [text])

  useEffect(() => {
    const root = ref.current
    if (!root) return
    for (const anchor of root.querySelectorAll('a')) {
      anchor.target = '_blank'
      anchor.rel = 'noopener noreferrer'
    }
    for (const pre of [...root.querySelectorAll('pre')]) {
      if (pre.parentElement?.classList.contains('code-block-wrap')) continue
      const wrap = document.createElement('div')
      wrap.className = 'code-block-wrap'
      const copy = document.createElement('button')
      copy.type = 'button'
      copy.className = 'code-copy-btn'
      copy.textContent = '复制代码'
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(pre.textContent || '')
          copy.textContent = '已复制'
          setTimeout(() => { copy.textContent = '复制代码' }, 1600)
        } catch {
          copy.textContent = '复制失败'
        }
      }
      pre.replaceWith(wrap)
      wrap.append(pre, copy)
    }
  }, [html])

  return <div ref={ref} className={`message-text markdown ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}
