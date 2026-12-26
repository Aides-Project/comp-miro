# Miro connection and verification

This package has no live client registration. No sandbox or public listing has been verified. Use the workspace host and an authorized operator for registration. Keep credentials out of the package, screenshots, fixtures and logs.

## Admission checklist

1. Confirm the reviewed repository identity and host signing policy. Use a dedicated [Miro developer team](https://developers.miro.com/docs/developer-team) with synthetic boards only, up to three boards and five collaborators. Obtain required team approval. Public distribution through the Miro Marketplace also needs [partner approval and listing review](https://developers.miro.com/changelog/updated-submission-process-for-the-miro-marketplace).
2. Register an [expiring OAuth grant](https://developers.miro.com/docs/getting-started-with-oauth) with exactly `boards:read`. A second, independently reviewed editor registration needs exactly `boards:read` and `boards:write`. Separate the test and production issuers. The trusted relay owns the registrations and the optional `miroEditor` configuration. The provider callback is the reviewed HTTPS issuer plus `/callback` under `/oauth/v1/{environment}/miro/{revision}`. The initiating desktop uses PKCE and its one-time loopback callback at `http://127.0.0.1:{port}/oauth/miro`. Check identity, allowed grant, expiry, renewal, rotation and [withdrawal](https://developers.miro.com/reference/revoke-token-v2) for each registration. Switching modes requires new consent.
3. Keep the host review closed until test identity, repository, callback, operator policy, expiry and distribution evidence match. Use the dedicated service profile `miro`, origin `https://api.miro.com`, subject `teamID:userID` and a separate Area binding for each selected account. Restrict resources to explicit `miro.TEAM_ID.BOARD_ID` values. Do not substitute a private token, a generic HTTP connector, an MCP endpoint or a second account.
4. Allow native display only. Check [Miro developer terms](https://miro.com/legal/developer-terms-of-use/) before any change of use. Keep board details, selections and derived counts out of model requests, indexes, automation, exports and third-party services. Disconnecting locally cannot prove provider withdrawal. Confirm the provider response and check the connected apps in Miro.

## Sandbox checks

| Check | Evidence to collect without private content |
| --- | --- |
| Read and scope | Authorize two boards and leave a third unselected. Open each separately. Reject the third, a different team, a changed user and write attempts under the reader. Check an empty frame, a top-level count and a limit response. Disallow data rows in widget results. |
| Geometry | In two frames, select six notes. Leave a shape unselected. Compare original and proposed centers, overlaps and [frame coordinates](https://developers.miro.com/docs/frame-coordinates-to-board-coordinates). Cancel once and verify no change. Approve and check each native ID, parent, text, dimensions, final position and untouched shape. Check text replacement separately. |
| Interrupted changes | Use a controlled replay for a lock, concurrent move, third-item failure and lost receipt. Check no subsequent move and no automatic retry. Refresh both clients. Match confirmed items and reconcile unknown outcomes before approving any remaining changes. |
| Withdrawal | Revoke during a read, remove one board and change accounts. Verify neither device shows stale board data or counts. Reject late replies, earlier approvals and old widget navigation. Check that completed work remains in Miro. |
| Release boundary | Record the build, tested service combination, date, observed status and redacted result. Treat local package validation, simulated operations, a live sandbox run and public approval as separate decisions. |

# 连接与复验

当前组件没有可用的正式注册，尚未实测沙箱或通过公开上架审核。由获准的运营方和工作区主机管理注册。安装包、截图、夹具和日志均不得包含凭据。

## 准入核对

1. 核实仓库身份和主机签名策略。使用[专用开发团队](https://developers.miro.com/docs/developer-team)，最多三块白板、五名协作者，只使用合成资料。按团队要求审批。Miro Marketplace 还须[伙伴准入和上架审核](https://developers.miro.com/changelog/updated-submission-process-for-the-miro-marketplace)。
2. 为只读应用注册[有到期时间的 OAuth 授权](https://developers.miro.com/docs/getting-started-with-oauth)，只申请 `boards:read`。编辑应用须单独审核，范围仅含 `boards:read` 和 `boards:write`。测试和生产分开。可信中继管理两项注册及可选的 `miroEditor` 配置。供应商使用受审 HTTPS 签发地址下的 `/oauth/v1/{environment}/miro/{revision}/callback`。发起的桌面端使用 PKCE 和一次性回环地址 `http://127.0.0.1:{port}/oauth/miro`。分别核实身份、授权、有效期、刷新、轮换和[撤销](https://developers.miro.com/reference/revoke-token-v2)。切换权限模式需重新同意。
3. 测试身份、仓库、回调、管理策略、期限和分发依据全部核准后才能开启主机配置。限定服务 `miro`、源站 `https://api.miro.com` 和主体 `团队编号:用户编号`。按账号分别绑定领域，逐项填写 `miro.团队编号.白板编号`。不得改用个人令牌、通用 HTTP、MCP 或其他账号。
4. 仅允许原生展示。用途变更前核实 [Miro 开发者条款](https://miro.com/legal/developer-terms-of-use/)。禁止把白板、选区和派生计数交给模型、索引、自动化、导出或第三方服务。在本地断开后，还须核实供应商回执和 Miro 已连接应用。

## 沙箱复验

- 授权两块白板，第三块不授权。分别打开已授权白板。拒绝第三块、异团队、换用户和只读写入。检查空框、顶层计数及限流。小组件结果不得含对象行。
- 在两个画框中选择六张便签，保留一个未选图形。核对原位、目标、重叠和[画框坐标](https://developers.miro.com/docs/frame-coordinates-to-board-coordinates)。先取消一次并确认零修改。批准后核对每个对象编号、归属、原文、尺寸、最终位置和未选图形。单独核验文字替换。
- 在受控回放中模拟锁定、并发移动、第三项失败及回执丢失。确认后续移动停止且无自动重试。刷新两端。对账已确认和结果不明的项目后，仅为剩余修改重新批准。
- 读取中撤权、移除一块白板、切换账号。检查两端旧内容和计数均清退，拒绝迟到响应、旧审批和过期小组件跳转。核实 Miro 上已完成的修改保留。
- 记录构建版本、服务组合、日期、观察到的状态和脱敏结果。分开登记本地包校验、模拟操作、沙箱实测和公开准入。
