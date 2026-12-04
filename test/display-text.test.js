import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visibleConversationText,sanitizeUserMessageText} from '../public/display-text.js';
test('hide metadata blocks but retain surrounding user content',()=>{
 assert.equal(visibleConversationText('<environment_context>\n<cwd>/private/path</cwd>\n</environment_context>\n请修复问题'),'请修复问题');
 assert.equal(visibleConversationText('前文\n<environment_context>secret</environment_context>\n正文\n<environment_context>other</environment_context>\n结尾'),'前文\n\n正文\n\n结尾');
 assert.equal(visibleConversationText('<environment_context>metadata</environment_context>'),'');
 assert.equal(visibleConversationText('正文\n<environment_context>incomplete'),'正文');
 assert.equal(visibleConversationText('解释 environment_context 的作用'),'解释 environment_context 的作用');
 assert.equal(visibleConversationText('<environment_context_example>example</environment_context_example>'),'<environment_context_example>example</environment_context_example>');
});
test('hide WorkBuddy cb_summary handoff blocks',()=>{
  const raw='<cb_summary>\nSummary of the conversation so far:\nsecret context\n</cb_summary>\n\n**结论：加仓不宜**';
  assert.equal(visibleConversationText(raw),'**结论：加仓不宜**');
  assert.equal(visibleConversationText('<cb_summary>only handoff</cb_summary>'),'');
});
test('extract WorkBuddy user_query inside system-reminder wrapper',()=>{
  const raw='<system-reminder data-role="user-context">secret</system-reminder>\n<user_query>败者食尘是什么</user_query>';
  assert.equal(sanitizeUserMessageText(raw),'败者食尘是什么');
});
test('hide conversation_history_summary handoff blocks',()=>{
  const raw='<conversation_history_summary>\nSummary of the conversation between an AI agent and a user.\n</conversation_history_summary>\n\n用户真实问题';
  assert.equal(visibleConversationText(raw),'用户真实问题');
  assert.equal(visibleConversationText('<conversation_history_summary>only</conversation_history_summary>'),'');
  assert.equal(visibleConversationText('<conversation_history_summary>truncated tail'),'');
});
