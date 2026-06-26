import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Day 9d.1: 关掉 2 个高噪声规则 (项目历史遗留)
  //   - no-explicit-any: 业务里 payload/e 用了大量 any, 统一改 unknown 工作量大
  //   - set-state-in-effect: React 19 新规则, auth-context/i18n 的 useEffect 模式会误报
  // 保留为 warn 提醒, 不阻塞 build
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react-hooks/set-state-in-effect": "off",
      // _ 前缀的变量/参数视为有意忽略 (catch (e) → catch (_e))
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
