# 澜图 · 台湾海峡近海海浪预报

[打开预报](https://jacksonalexxander.github.io/lantu-wave/)　·　[逐场复盘](https://jacksonalexxander.github.io/lantu-wave/#typhoon)　·　[平潭风场](https://jacksonalexxander.github.io/lantu-wave/#farm)　·　[云端运行记录](https://github.com/JacksonAlexXander/lantu-wave/actions/workflows/forecast.yml)

云端在每小时第 7、22、37、52 分钟计划检查报次，当前小时的完整预报已发布时跳过，已保存但网页尚未同步时补发。需要新一期时获取最新资料并生成十个海域格点和资料可用浮标的未来 24 小时有效波高。公布北京时间起报和模型覆盖情况。执行排队、输入延迟或上游故障均可能影响更新。预报计算和发布不依赖访问者的电脑，页面打开后每五分钟检查新报次。

## 如何判断预报是否可用

- 优先使用四站 V4 试验版。风压或波浪场不完整时按站回退，有效观测不足时对应浮标缺报。平潭东侧等十格点使用独立的格点模型。四站表现不能视为平潭风机同址精度。
- 核心格点资料、时间检查或推理失败时保留上次成功发布的页面。满两小时未更新时标记延迟，满一天转为历史回看。
- 台风检验为历史回算，部分调整参考了 2026 年误差。“预报跟踪”只比较保存后才到达的观测。在线按最近 24 个有配对的报次展示，较早的预报可由发布历史核查。
- 仅用于科研与教学。请以主管部门的预警、预报和现场规定为准。

## 运行与数据

GitHub Actions 在标准 Linux 环境中只读获取独立维护的推理包，核实版本和模型文件，校验报次与数据完整性。Pages 只发布 web 目录。网页的“检查更新”读取已发布数据，不触发云端计算。模型训练和定期预报生成分开进行。

气象与海况预报来自 [Open-Meteo](https://open-meteo.com/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，已加工）和 [NOAA GFS Wave](https://registry.opendata.aws/noaa-gfs-bdp-pds/)。浮标资料来自[交通部中央氣象署](https://opendata.cwa.gov.tw/)和經濟部水利署，按政府資料開放授權條款第 1 版使用。Generated using E.U. Copernicus Marine Service Information. 详见站内“数据与方法”及各图表来源。
