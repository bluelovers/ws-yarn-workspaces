# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [1.0.23](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.22...@yarn-tool/ignore@1.0.23) (2026-12-29)


### BREAKING CHANGES

* **@yarn-tool/ignore:** 新增檔案抬頭 (file header) 偵測功能



### 🐛　Bug Fixes

* **@yarn-tool/ignore:** 在測試腳本中整合檔案抬頭偵測邏輯 ([b5726c7](https://github.com/bluelovers/ws-yarn-workspaces/commit/b5726c78b7ccc8bfaf77214bfb8e0ba4b7089444))
* **@yarn-tool/ignore:** 擴充 &#x60;addList&#x60; 選項以支援保留註解與空行 ([11c797a](https://github.com/bluelovers/ws-yarn-workspaces/commit/11c797ae7f786a7092a6f73c255acc2b1f0c5205))


### ✨　Features

* **@yarn-tool/ignore:** 提取檔案抬頭偵測邏輯至預設配置 ([f062d4e](https://github.com/bluelovers/ws-yarn-workspaces/commit/f062d4e91af51dbbd2a8977ff2444aead9ec3680))
* **@yarn-tool/ignore:** 實作檔案抬頭 (file header) 的合併與覆蓋策略 ([52c7dae](https://github.com/bluelovers/ws-yarn-workspaces/commit/52c7daedb725070020b02ec3615fdb2d975dd5b0))
* **@yarn-tool/ignore/preset:** 新增進階檔案抬頭偵測器 ([be011b8](https://github.com/bluelovers/ws-yarn-workspaces/commit/be011b817f3c81825adce0e64df85c379f4c030b))


### 📦　Code Refactoring

* **@yarn-tool/ignore:** 新增檔案抬頭 (file header) 偵測功能 ([0aa6e90](https://github.com/bluelovers/ws-yarn-workspaces/commit/0aa6e904ba9677368f8bf2350ad05c4af63da545))
* **@yarn-tool/ignore:** 優化 &#x60;addPatterns&#x60; 邏輯並修正註解說明 ([6de6fd9](https://github.com/bluelovers/ws-yarn-workspaces/commit/6de6fd953aedca23dd02fa42072151498df4816d))
* **@yarn-tool/ignore:** 移除程式碼註解中的英文說明 ([c498ede](https://github.com/bluelovers/ws-yarn-workspaces/commit/c498ede21cfa81ab49f5c125d980457465f7b54c))
* **@yarn-tool/ignore/test:** 優化測試輔助工具與重構測試路徑管理 ([8406b00](https://github.com/bluelovers/ws-yarn-workspaces/commit/8406b00b567f32964f7099a7dd1dc2b99bdb2fa2))


### 🚨　Tests

* **@yarn-tool/ignore:** 擴充檔案抬頭偵測功能的單元測試 ([2577966](https://github.com/bluelovers/ws-yarn-workspaces/commit/2577966f18fe2a3ef3b7c195038ee88b6a00c0e1))
* **@yarn-tool/ignore:** 新增快取合併情境測試案例 ([5a236d3](https://github.com/bluelovers/ws-yarn-workspaces/commit/5a236d333bf43a82a33f79a311ee29274e71bedf))
* **@yarn-tool/ignore:** 新增 &#x60;addList&#x60; 混合輸入的測試案例 ([85925fa](https://github.com/bluelovers/ws-yarn-workspaces/commit/85925fa5c8d0f6a51d0b8f8f213f53b1d3ef2817))
* **@yarn-tool/ignore:** 移除測試檔案中的英文註解與說明 ([deb7565](https://github.com/bluelovers/ws-yarn-workspaces/commit/deb756577ef9b992ec21961cb326d5bec4c403d6))


### 🛠　Build System

* update build ([17eabaa](https://github.com/bluelovers/ws-yarn-workspaces/commit/17eabaa0c0eb51bb8c6b7fcbf879671224f3dc57))
* update build ([892e380](https://github.com/bluelovers/ws-yarn-workspaces/commit/892e380e5e50fe1b40a92b0706d8f65ebf56f9bb))


### 🔖　Miscellaneous

* . ([17832d8](https://github.com/bluelovers/ws-yarn-workspaces/commit/17832d897764f603e2b227e5eea159f73842430f))


## [1.0.22](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.21...@yarn-tool/ignore@1.0.22) (2026-12-26)



### 🔖　Miscellaneous

* . ([33f7525](https://github.com/bluelovers/ws-yarn-workspaces/commit/33f75258d215efc7616ad1e60c88ff1dbec861af))


## [1.0.21](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.20...@yarn-tool/ignore@1.0.21) (2026-12-25)


### BREAKING CHANGES

* **@yarn-tool/ignore:** 擴充 IgnoreFile 建構函式支援多種輸入格式



### ✨　Features

* **@yarn-tool/ignore:** 新增靜態 cloneIgnoreFile 方法 ([28e42e4](https://github.com/bluelovers/ws-yarn-workspaces/commit/28e42e48912bce05151a3fa6ac9323889cbcd47b))


### 📦　Code Refactoring

* **@yarn-tool/ignore:** 擴充 IgnoreFile 建構函式支援多種輸入格式 ([8676eb4](https://github.com/bluelovers/ws-yarn-workspaces/commit/8676eb406c1dde4893ec013c879325d892fb6f21))
* **static-file:** 重構 ignore 檔案合併方向的命名與邏輯 ([90e0dfe](https://github.com/bluelovers/ws-yarn-workspaces/commit/90e0dfee9db340feb866836628c336cd7f22ac33))


### 🚨　Tests

* **@yarn-tool/ignore:** 完善測試環境與新增 IgnoreFile 整合測試 ([0fc3b15](https://github.com/bluelovers/ws-yarn-workspaces/commit/0fc3b15415f9a174ab7876a493f390f88142dda8))


### 🛠　Build System

* update build ([7a046f6](https://github.com/bluelovers/ws-yarn-workspaces/commit/7a046f644b43a813eebcad1e19260fed89ef417f))


### 🔖　Miscellaneous

* . ([932e125](https://github.com/bluelovers/ws-yarn-workspaces/commit/932e125f59b4681f684cbd0e6cdd065ef9c95f35))


## [1.0.20](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.19...@yarn-tool/ignore@1.0.20) (2026-12-21)

**Note:** Version bump only for package @yarn-tool/ignore





## [1.0.19](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.18...@yarn-tool/ignore@1.0.19) (2026-12-20)



### 📌　Dependencies

* update deps ([9919acb](https://github.com/bluelovers/ws-yarn-workspaces/commit/9919acb5b08e67b645a0245176fe6e026412e54c))


## [1.0.18](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.17...@yarn-tool/ignore@1.0.18) (2026-12-20)

**Note:** Version bump only for package @yarn-tool/ignore





## [1.0.17](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.16...@yarn-tool/ignore@1.0.17) (2026-11-26)

**Note:** Version bump only for package @yarn-tool/ignore





## [1.0.16](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.15...@yarn-tool/ignore@1.0.16) (2026-11-23)

**Note:** Version bump only for package @yarn-tool/ignore





## [1.0.15](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.14...@yarn-tool/ignore@1.0.15) (2026-11-20)



### 🛠　Build System

* **deps:** 更新多個套件的依賴版本 ([6f4146b](https://github.com/bluelovers/ws-yarn-workspaces/commit/6f4146b8ecc36bf5e4d653aa0c93af47e62f753e))


## [1.0.14](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.13...@yarn-tool/ignore@1.0.14) (2026-11-17)



### 🔖　Miscellaneous

* . ([a2300c0](https://github.com/bluelovers/ws-yarn-workspaces/commit/a2300c00ad5bbf6f35cae1a9887309b423c0291b))


## [1.0.13](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.12...@yarn-tool/ignore@1.0.13) (2026-11-17)



### 🔖　Miscellaneous

* . ([9562e17](https://github.com/bluelovers/ws-yarn-workspaces/commit/9562e17a66fd1f97b655ced8f2488240a582ec5c))


## [1.0.12](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.11...@yarn-tool/ignore@1.0.12) (2026-11-17)

**Note:** Version bump only for package @yarn-tool/ignore





## [1.0.11](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.10...@yarn-tool/ignore@1.0.11) (2026-11-16)

**Note:** Version bump only for package @yarn-tool/ignore





## [1.0.10](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.9...@yarn-tool/ignore@1.0.10) (2026-11-16)

**Note:** Version bump only for package @yarn-tool/ignore





## [1.0.9](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.8...@yarn-tool/ignore@1.0.9) (2026-11-16)



### 🛠　Build System

* **deps:** 升級全域與各套件依賴版本 ([0a9d622](https://github.com/bluelovers/ws-yarn-workspaces/commit/0a9d62215ff38dc47bae00e54cbe7b2bfa356a27))



## [1.0.8](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.7...@yarn-tool/ignore@1.0.8) (2026-11-03)



### 🔖　Miscellaneous

* . ([1be2304](https://github.com/bluelovers/ws-yarn-workspaces/commit/1be2304b656717382ffb81e12545e450d3767893))



## [1.0.7](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.6...@yarn-tool/ignore@1.0.7) (2026-11-03)

**Note:** Version bump only for package @yarn-tool/ignore





## [1.0.6](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.5...@yarn-tool/ignore@1.0.6) (2026-11-03)



### ✨　Features

* **pkg:** 更新測試腳本與類型定義 ([e82f671](https://github.com/bluelovers/ws-yarn-workspaces/commit/e82f671a516c744c6109375121b3bf3dfd112c4a))



## [1.0.5](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.3...@yarn-tool/ignore@1.0.5) (2026-10-24)



### ♻️　Chores

* **deps:** 更新依賴項目與調整 package.json 配置 ([e082d18](https://github.com/bluelovers/ws-yarn-workspaces/commit/e082d188bc5a1bb34fc940317b6ae9f2c2c539b0))


### 🔖　Miscellaneous

* . ([cef8450](https://github.com/bluelovers/ws-yarn-workspaces/commit/cef8450b790e43ca29fc3d1b4d527ea3eef9ea9a))
* . ([acaa8dd](https://github.com/bluelovers/ws-yarn-workspaces/commit/acaa8ddd7415c201ed2c7cc684327528db12463f))



## [1.0.4](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.3...@yarn-tool/ignore@1.0.4) (2026-10-24)



### ♻️　Chores

* **deps:** 更新依賴項目與調整 package.json 配置 ([e082d18](https://github.com/bluelovers/ws-yarn-workspaces/commit/e082d188bc5a1bb34fc940317b6ae9f2c2c539b0))



## [1.0.3](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.2...@yarn-tool/ignore@1.0.3) (2026-10-14)

**Note:** Version bump only for package @yarn-tool/ignore





## [1.0.2](https://github.com/bluelovers/ws-yarn-workspaces/compare/@yarn-tool/ignore@1.0.1...@yarn-tool/ignore@1.0.2) (2026-10-12)



### 🔖　Miscellaneous

* . ([2ce14fc](https://github.com/bluelovers/ws-yarn-workspaces/commit/2ce14fcf8272584c51c4ba43b87a488f105c2f63))



## 1.0.1 (2026-10-12)


### BREAKING CHANGES

* **static-file:** 支援在重置靜態檔案時自動合併既有的 ignore 規則
* **fix-all:** 重構靜態檔案判定函式名稱以提升語意清晰度
* **ignore:** 重構內部架構並優化換行符號處理邏輯
* **ignore:** IFinalizeIgnoreLinesOptions 的屬性名稱已變更。



### ✨　Features

* **@yarn-tool/ignore:** 完善行模型整理選項與測試快照 ([8a9b28f](https://github.com/bluelovers/ws-yarn-workspaces/commit/8a9b28ff59071b834d5d6208a4de979b8439df8a))
* **ignore:** 引入行解析 (Tokenization) 機制並擴充去重控制選項 ([eaec5e4](https://github.com/bluelovers/ws-yarn-workspaces/commit/eaec5e439ebed6a50d23a54ce3f78e37dd6e1686))
* **ignore:** 擴充 IgnoreFile API 並優化規則處理流程 ([496a0f5](https://github.com/bluelovers/ws-yarn-workspaces/commit/496a0f5455e55c60fec51999e42201af61dbd472))
* **static-file:** 支援在重置靜態檔案時自動合併既有的 ignore 規則 ([11ab7c6](https://github.com/bluelovers/ws-yarn-workspaces/commit/11ab7c6023e142b74694365fe9a0f78e3c000d92))


### 📦　Code Refactoring

* **fix-all:** 重構靜態檔案判定函式名稱以提升語意清晰度 ([f6d2bc9](https://github.com/bluelovers/ws-yarn-workspaces/commit/f6d2bc9f2c4698b23ce2eb86f8fbe4a159b7f15d))
* **ignore:** 建立內部工具以存取 ignore 套件之規則狀態 ([e326ced](https://github.com/bluelovers/ws-yarn-workspaces/commit/e326cedd77a668ff0d0db9cc4b8beafa10198ea3))
* **ignore:** 模組化內部邏輯並統一類型定義 ([63b45c2](https://github.com/bluelovers/ws-yarn-workspaces/commit/63b45c2427cb3d4b745436f93239a418bb9c4f81))
* **ignore:** 重構內部架構並優化換行符號處理邏輯 ([2067ef8](https://github.com/bluelovers/ws-yarn-workspaces/commit/2067ef8fd69a054a040c77c759804c94ab20de8d))
* **ignore:** 重構整理選項命名並為 IgnoreFile 新增比對快取 ([cbe59e1](https://github.com/bluelovers/ws-yarn-workspaces/commit/cbe59e13c038737ccd6caaae942fc1634d3dde45))


### 🚨　Tests

* **@yarn-tool/static-file:** 建立基於分類片段的忽略規則測試架構 ([f0a15c1](https://github.com/bluelovers/ws-yarn-workspaces/commit/f0a15c1f7306c5d61d0779be35e3635504190963))


### 🛠　Build System

* update build ([5fb6966](https://github.com/bluelovers/ws-yarn-workspaces/commit/5fb6966a57ec31ba89d8c20aa676c60755b7b286))
* update build ([1db015f](https://github.com/bluelovers/ws-yarn-workspaces/commit/1db015f41dcbeefe79a00731301d9da6e5bcfe2d))
* update build ([1e5d5d0](https://github.com/bluelovers/ws-yarn-workspaces/commit/1e5d5d03f239e0d4c1229dd0deb21ccf4969736b))
* update build ([70eb8df](https://github.com/bluelovers/ws-yarn-workspaces/commit/70eb8df609482fd879a15ec5b73098b295e3179d))


### 🔖　Miscellaneous

* **@yarn-tool/ignore:** 新增 ignore 檔案處理工具包 ([8776549](https://github.com/bluelovers/ws-yarn-workspaces/commit/8776549e50f046b22a122de86101614ae154a1bb))
