// Presentation only: leave imported source records intact.
export function visibleConversationText(text) {
  return String(text ?? '')
    .replace(/<environment_context(?:\s[^>]*)?>[\s\S]*?(?:<\/environment_context\s*>|$)/gi, '')
    .replace(/<system-reminder(?:\s[^>]*)?>[\s\S]*?<\/system-reminder\s*>/gi, '')
    .replace(/<system-reminder(?:\s[^>]*)?>[\s\S]*$/gi, '')
    // WorkBuddy / Agent 续聊注入的压缩会话，不是给用户看的正文
    .replace(/<cb_summary>[\s\S]*?<\/cb_summary>/gi, '')
    .replace(/<cb_summary>[\s\S]*$/gi, '')
    .replace(/<conversation_history_summary>[\s\S]*?<\/conversation_history_summary>/gi, '')
    .replace(/<conversation_history_summary>[\s\S]*$/gi, '')
    .replace(/<timestamp>[\s\S]*?<\/timestamp\s*>/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** User turns: pull real question out of Cursor / WorkBuddy wrappers. */
export function sanitizeUserMessageText(text) {
  const source = String(text ?? '');
  const tagged = /<user_query>\s*([\s\S]*?)\s*<\/user_query>/i.exec(source);
  const core = tagged ? tagged[1] : source.replace(/<user_query>\s*/gi, '').replace(/<\/user_query>/gi, '');
  return visibleConversationText(core);
}

// Only recognize attachment declarations inside the imported pasted-files section.
// Absolute paths come in two shapes: POSIX `/a/b`, and Windows `C:\a\b`. Matching
// only the POSIX form silently dropped every Windows attachment — the section
// stayed in the body and the download link never appeared.
export function pastedDocuments(text) {
  const files=[];
  const source=String(text??'');
  const section=/^# Files pasted by the user:[^\n]*\n([\s\S]*?)(?=^# (?!#)|$(?![\s\S]))/m.exec(source);
  if(!section)return {text:source,files};
  const cleaned=section[1].replace(/^##\s+(.+?):\s*([A-Za-z]:[\\/][^\r\n]+|\/[^\r\n]+)\s*$/gm,(line,label,path)=>{
    path=path.trim();files.push({label:label.replace(/^"|"$/g,''),path,name:path.split(/[\\/]/).pop()||'文档'});return '';
  });
  return {text:files.length?source.replace(section[0],cleaned.trim()):source,files};
}
