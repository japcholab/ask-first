// GenRank.com이 매주 같은 질문을 던지는 AI 여섯 곳. id는 이 저장소에서 쓰는 짧은 이름이다.
export const AIS = [
  { id: 'gpt', api: 'openai/', name: 'ChatGPT', open: 'https://chatgpt.com/' },
  { id: 'claude', api: 'anthropic/', name: 'Claude', open: 'https://claude.ai/new' },
  { id: 'gemini', api: 'google/gemini', name: 'Gemini', open: 'https://gemini.google.com/app' },
  { id: 'aio', api: 'serpapi/google-ai-overview', name: '구글 AI 개요', open: 'https://www.google.com/' },
  { id: 'tab', api: 'serpapi/naver-ai-mode', name: '네이버 AI탭', open: 'https://search.naver.com/' },
  { id: 'brief', api: 'serpapi/naver-ai-overview', name: '네이버 AI 브리핑', open: 'https://search.naver.com/' },
];
export const aiOf = (model) => AIS.find((a) => model.startsWith(a.api))?.id || null;
export const aiName = (id) => AIS.find((a) => a.id === id)?.name || id;
