# Hermes 交接：mingli Vercel 部署与验证

日期：2026-07-13
项目目录：`/Users/chenchao/mingli`
正式域名：`https://mingli.dev`
GitHub：`jmueth59/mingli`
Vercel Team：`svenshop`
Vercel Project：`mingli`

## 1. 当前生产状态

- 当前生产代码快照：`b6382d4f62575f8fbb367eed4f452a2f5c85918d`
- 当前生产 Deployment ID：`dpl_9wJEBXxGVJRrzCiU2mY8zd1iiJEc`
- 当前生产 Deployment URL：`https://mingli-jkrw630k1-svenshop.vercel.app`
- Vercel Inspector：`https://vercel.com/svenshop/mingli/9wJEBXxGVJRrzCiU2mY8zd1iiJEc`
- 已绑定：`mingli.dev`、`www.mingli.dev`
- 认证 Smoke Run：`https://github.com/jmueth59/mingli/actions/runs/29256004204`
- Smoke 结果：`24 passed, 0 failed`

## 2. 本次自动部署失败的真实原因

Vercel 与正确的仓库和分支已经连接：

- Repository：`jmueth59/mingli`
- Production Branch：`main`

失败不是仓库关联问题。以下四个提交的作者是：

```text
chenchao <chenchao@local>
```

Vercel Activity 给出的原因是：该 GitHub 用户没有 Vercel 账号或项目权限，因此 Git Deployment 被标记为 `BLOCKED`。

受影响提交：

```text
c25a5e1
f6bf412
d5435fb
b6382d4
```

## 3. 提交前必须检查 Git 身份

正确身份：

```text
jmueth59 <jmueth59@gmail.com>
```

每次提交前执行：

```bash
git config --get user.name
git config --get user.email
```

如不正确，只设置本仓库：

```bash
git config user.name "jmueth59"
git config user.email "jmueth59@gmail.com"
```

提交后、推送前再次检查：

```bash
git show -s --format='%H%n%an <%ae>%n%cn <%ce>%n%s' HEAD
```

要求作者和提交者都不能是 `chenchao@local`。Hermes 不得通过 `GIT_AUTHOR_*`、`GIT_COMMITTER_*`、`--author` 或自定义提交脚本覆盖上述身份。

不要改写已经上线的历史提交。只需保证后续新提交使用正确身份。

## 4. 日常部署流程

### 4.1 推送前

```bash
cd /Users/chenchao/mingli
git status --short
git show -s --format='%h | %an <%ae> | %cn <%ce> | %s' HEAD
npm run build
```

不得提交或上传：

- `.env*`
- `.vercel/`
- 密钥、Token、Cookie
- `.codex/audits/` 等与产品构建无关的本地资料，除非用户明确要求提交

### 4.2 正常推送

```bash
git push origin main
```

推送后查看 Vercel Activity：

```bash
vercel activity --project mingli --limit 20
```

正常情况下应看到新提交进入构建，最终状态为 `Ready`，而不是 `Blocked`。

### 4.3 确认正式域名指向新部署

```bash
vercel inspect https://mingli.dev
```

必须确认：

- `target` 是 `production`
- `status` 是 `Ready`
- 创建时间对应本次部署
- `mingli.dev` 和 `www.mingli.dev` 都在 Aliases 中

## 5. Git 自动部署被阻止时的诊断

先检查 Activity，不要反复制造空提交：

```bash
vercel activity --project mingli --limit 30
```

再检查被阻止的部署：

```bash
vercel inspect <deployment-url> --format=json
```

如果 `readyState` 是 `BLOCKED`，重点检查 Activity 中是否出现：

```text
blocked due to insufficient permissions
```

以及提交作者是否为未授权邮箱。

注意：对 `BLOCKED` 部署执行 `vercel redeploy` 无效，Vercel 会返回：

```text
This deployment can not be redeployed. Please try again from a fresh commit.
```

## 6. 应急直部署流程

仅在 Git 自动部署被阻止、但用户明确要求立即上线时使用。

不要直接从当前脏工作区执行 `vercel deploy --prod`，因为 CLI 可能把未跟踪文件一起上传。必须从目标 Git 提交导出干净快照：

```bash
cd /Users/chenchao/mingli

DEPLOY_SHA="$(git rev-parse HEAD)"
DEPLOY_DIR="$(mktemp -d /tmp/mingli-vercel-deploy.XXXXXX)"

git archive "$DEPLOY_SHA" | tar -x -C "$DEPLOY_DIR"
mkdir -p "$DEPLOY_DIR/.vercel"
cp .vercel/project.json "$DEPLOY_DIR/.vercel/project.json"

cd "$DEPLOY_DIR"
vercel deploy --prod --yes
```

成功输出必须同时包含：

```text
Deployment completed
Aliased https://mingli.dev
readyState: READY
```

该方式部署的是 `DEPLOY_SHA` 的干净文件快照，不包含原工作区未跟踪文件。

应急直部署只能解决当次上线，不能修复 Git 提交作者问题。后续提交仍必须使用 `jmueth59 <jmueth59@gmail.com>`。

## 7. 上线后基础验证

### 7.1 页面与错误边界

```bash
curl -fsSL -o /dev/null -w 'ziwei-deep HTTP %{http_code}\n' \
  https://mingli.dev/ziwei-deep

curl -sS -o /tmp/mingli-invalid.json -w 'invalid JSON HTTP %{http_code}\n' \
  -X POST https://mingli.dev/api/ziwei-skill/analyze \
  -H 'content-type: application/json' \
  --data '{invalid'
```

预期：

```text
ziwei-deep HTTP 200
invalid JSON HTTP 400
```

### 7.2 Google OAuth 入口

```bash
curl -sS -D /tmp/mingli-google-headers.txt -o /dev/null \
  https://mingli.dev/api/auth/google/start
```

预期状态为 `307`，`Location` 指向 `accounts.google.com`。不要在日志中输出 OAuth 密钥。

### 7.3 登录态生产 Smoke

仓库已经配置 GitHub Secret `SMOKE_SESSION_COOKIE`。手动执行：

```bash
gh workflow run post-deploy-smoke-authenticated --ref main
sleep 2
gh run list --workflow post-deploy-smoke-authenticated --limit 3
```

取得 Run ID 后：

```bash
gh run watch <run-id> --exit-status
gh run view <run-id> --log
```

验收标准：

```text
24 passed, 0 failed
```

该工作流验证：

- 登录 Session
- Credits API
- 八字基准四柱
- 晚子时换日
- 真太阳时
- 起名与八字校时一致性
- 非法公历日期
- 紫微早子时与晚子时差异

现有工作流默认不调用 AI Provider，日志会显示：

```text
Optional AI stream smoke skipped
```

因此不能把该工作流成功表述为“真实 AI 内容生成已经验证”。

## 8. 安全要求

- 不打印或提交 Vercel Token、数据库凭据、OAuth Secret、Waffo 私钥和 Session Cookie。
- 不使用 `vercel env pull` 后把生成文件加入 Git。
- 不从脏工作区直接做生产直部署。
- 不因部署被阻止而反复制造空提交。
- 不修改 Production 环境变量，除非用户明确要求并确认具体变量。
- 部署完成后必须报告 Deployment ID、正式域名状态和 Smoke Run ID。

## 9. 本次结论

生产环境已经恢复到 `b6382d4` 的干净快照。当前问题已上线解决，但 Git 自动部署能否持续正常，取决于后续提交是否保持正确的 GitHub/Vercel 身份：

```text
jmueth59 <jmueth59@gmail.com>
```
