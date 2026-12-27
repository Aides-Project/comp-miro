# Aides 的 Miro 组件

[English](README.md)

## 概述 {#overview}

打开 Miro 白板，查看画框，在原生画布上排列便签或图形。每处修改都可以先预览。连接真实服务需要经过审核的 Miro 授权配置，安装组件不会开通服务。

## 功能 {#features}

- 平移、缩放或框选，查看画框、便签、图形和可见对象之间的连线。白板只加载了一部分时仅可查看。
- 新增方形便签、矩形、圆形、三角形或菱形。可以用最多 1,000 个 UTF-8 字节的纯文本替换对象文字，替换会移除原有格式。
- 一次移动 1 至 8 个可编辑对象，或在各自所属的画框内排成两列。核对原位、目标和重叠提示。移动会保留文字、尺寸和原画框。
- 只读小组件统计指定画框的直接子对象或画布顶层对象。计数排除连线，可能包含画布未绘制的对象类型。查看总数时请核对统计时间和状态。

## 开始使用 {#getting-started}

1. 在目标领域启用 Miro，通过工作区主机连接相应团队和账号。选择原生展示用途和需要的操作。先启用白板读取，需要小组件时再启用计数。
2. 每行填写一个已授权的白板，格式为 `miro.团队编号.白板编号`。向团队管理员核实数字团队编号。复制白板网址中 `/app/board/` 后的[白板编号](https://developers.miro.com/docs/miro-live-embed-with-a-direct-link)，保留末尾等号。例如团队 `120` 的白板 `uXjVOabc123=` 应填写 `miro.120.uXjVOabc123=`。不要带斜杠、网址参数或令牌。
3. 在“团队与白板”中选择白板，点按“打开白板”。选择画框、顶层画布或全部画框。用“平移”调整视野，用“框选”选择对象，也可在“对象与连线”中逐项勾选。
4. 若已开通编辑，单独申请编辑授权，只启用所需操作。用“新增对象”添加便签或图形，选中一个可编辑对象后可用“编辑文本”替换文字。预览修改，点按“审核更改”，核对账号、白板、受影响的对象和目标。协作者可能看到变化或收到通知。只批准符合预期的修改。核对回执并刷新后再继续编辑。

在“编辑小组件”中可以预览小、中、大三种尺寸，默认使用中号。预览中的 18 个对象和检查时间均为示例，预览不会访问 Miro。

添加“Miro 对象数”小组件时，请选择与画布相同的连接。填写获准的白板标识和“画框”菜单中 # 后的数字。统计顶层对象请填写 `canvas`。请勿在小组件别名中填写私密名称。检查完整时，零才表示没有匹配对象。横线表示未返回数值。点按小组件标题定位画框，核对白板后选择“打开白板”。

## 示例 {#examples}

询问“怎样把选中的六张便签按两列排好？”即使尚未连接 Miro，“排列 Miro 便签”技能仍可说明步骤。它看不到选区，无法批准修改或核实结果。请直接在画布上选择对象，避免在聊天中提供白板资料。选中六张可编辑便签，点按“两列排列”，对照预览与原位。核对未选对象及画框边界。存在重叠或空间不足时请取消。

移动按顺序执行。若第三项失败，协作者可能已经看到前两项的位置变化。逐项核对回执，点按“刷新白板”。结果不明时到 Miro 确认。排除已完成的项目，处理锁定或冲突，只为剩余修改重新预览并批准。只剩一张便签时，请用“移动距离…”并核对落点。新增便签等操作遇到超时或回执丢失时，也须先核实再决定是否重试。

## 使用条件 {#requirements}

需要 Aides 0.8.6 或更高版本、第 4 版原生展示、Miro 画布和服务适配器。客户端和工作区主机均须支持 `service:1`、`ecosystemServices:2`、`serviceGroups:1` 和 `widgetPresentation:1`。请先升级不兼容的设备。各套餐均支持[白板权限](https://developers.miro.com/reference/scopes)。需要联网、Miro 账号、各白板访问权及所在团队要求的审批。组件不会发起购买。

若缺少经审核的登录配置，请联系工作区管理员核实注册状态。缺少编辑注册时无法修改。请勿粘贴令牌。连接中断后先核实账号与白板权限，重连并重新选择资源。遇到限流，请等待提示的时间。白板加载不全时，等协作编辑结束后再刷新。较大的白板可能超出读取上限，请到 Miro 核查遗漏内容。

## 权限 {#permissions}

主机通过经审核的 [OAuth 连接](https://developers.miro.com/docs/getting-started-with-oauth)授权指定团队和用户。浏览只需 `boards:read`。编辑需要另行注册，同时具备 `boards:read` 和 `boards:write` 以便回读。每次修改须单独批准。Miro 会收到白板请求、对象编号和批准的修改。组件不提供删除、管理成员权限或自动重试。核对版本后至写入前仍可能发生并发编辑。

白板资料和派生计数仅用于原生展示。技能不能操作白板。组件不开放模型访问、跨服务转发、后台自动化、索引或向量检索，也不将白板内容写入组件数据集。使用时须遵守 [Miro 开发者条款](https://miro.com/legal/developer-terms-of-use/)。

若要停止访问，请在领域中关闭相关操作或移除白板。断开账号连接并到 Miro 核实撤权，尤其是断开过程曾中断时。必要时在 Miro 中移除已连接的应用。卸载组件会保留 Miro 上的白板和已经完成的修改。重装或升级后请核对账号、资源和已经关闭的操作。

## 开发 {#development}

使用 Node.js 24.12 或更高版本。本开发版使用 `component/connectors/`。在[固定版本工具](https://github.com/Aides-Project/components/tree/62a415fbe88026cf3556d43ffaf778fe7aac7020)升级前，本地检查须使用支持该目录和小组件预览契约 v1 的同一版 CLI 和 SDK。将 AIDES_COMPONENT_CLI 设为该版本 cli/index.mts 的绝对路径。按[英文开发步骤](README.md#development)执行检查。安装前确认 `inspect` 的 hostRequirements 包含 service v1、ecosystemServices v2、serviceGroups v1 和 widgetPresentation v1。

~~~sh
node "$AIDES_COMPONENT_CLI" inspect
node "$AIDES_COMPONENT_CLI" validate
node "$AIDES_COMPONENT_CLI" locales
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
node --test test/*.test.mjs
node "$AIDES_COMPONENT_CLI" publication check
node "$AIDES_COMPONENT_CLI" publication check --version 1.0.0
node "$AIDES_COMPONENT_CLI" package component dist
node "$AIDES_COMPONENT_CLI" verify dist/miro-1.0.0.zip dist/miro-1.0.0.zip.sha256
~~~

将 AIDES_DEBUG_SERVER 设为对应的调试版 AidesServer 可执行文件绝对路径。在一次性工作区中检查能力协商和离线安装、卸载流程。

~~~sh
node "$AIDES_COMPONENT_CLI" inspect dist/miro-1.0.0.zip
node test/isolated.mjs dist/miro-1.0.0.zip
node "$(dirname "$AIDES_COMPONENT_CLI")/isolated.mts" dist/miro-1.0.0.zip
~~~

本地 ZIP 不包含 Miro 账号。测试会核实仅保存白板编号无法读取白板。取得沙箱授权后按[连接与复验指南](CONNECTION.md)操作。用英语和简中预览正常、空白、错误和拒绝状态。生产使用需单独通过签名目录及服务审核。

## 贡献 {#contributing}

遵循[贡献指南](CONTRIBUTING.md)，仅使用合成数据。同步更新双语文档、测试和[变更记录](CHANGELOG.md)。

## 许可 {#license}

本组件采用 [MIT 许可](LICENSE)。Miro 白板及内容的权利归原权利人。
