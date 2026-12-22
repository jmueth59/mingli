import { redirect } from "next/navigation";

// 改版第一批: / 已合并为产品落地页, /home 重定向到 / (保留旧链接可用)
export default function HomePage() {
  redirect("/");
}
