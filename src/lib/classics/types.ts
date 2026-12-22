/**
 * 经典主题改写摘要查询库 — 类型定义
 *
 * 收录文本为现代仿古改写摘要，非古籍原文逐字收录；
 * 来源与版权状态以实际撰写来源为准，不得以「公版原文」名义呈现。
 * 数据静态打包，Next.js 启动时一次性加载到内存，零 DB 依赖。
 */

export interface Paragraph {
  /** 段落唯一 id（用于锚点跳转） */
  id: string;
  /** 段落序号（章节内） */
  idx: number;
  /** 段落文本（现代仿古改写摘要，非古籍原文逐字收录） */
  text: string;
  /** 现代翻译（可选，未来填充） */
  translation?: string;
  /** 倪师注解（可选，标注来源） */
  niNote?: string;
}

export interface Chapter {
  /** 章节标题（如"卷一"、"总论篇"）*/
  title: string;
  /** 章节副标题/简介（可选）*/
  subtitle?: string;
  paragraphs: Paragraph[];
}

export interface Book {
  /** 书名 */
  title: string;
  /** 书 slug（URL 用，如 'guisuifu'）*/
  slug: string;
  /** 朝代 */
  dynasty: string;
  /** 作者（多人或不详时填"不详"或多人）*/
  author: string;
  /** 简介 */
  intro: string;
  /** 本站收录字数：段落 text 字符数（含标点），脚本实数；非原书字数 */
  wordCount: number;
  chapters: Chapter[];
}

export interface SearchHit {
  bookSlug: string;
  bookTitle: string;
  chapterTitle: string;
  paragraphId: string;
  /** 高亮片段（含 <mark> 标签） */
  snippet: string;
  /** 段落文本（现代仿古改写摘要） */
  text: string;
}
