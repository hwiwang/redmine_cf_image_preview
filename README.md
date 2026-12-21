# Redmine Custom Field Image Preview

兼容 **Redmine 5 / 6 / 7**（支持 Zeitwerk 自动加载与 Propshaft 资源管线）的轻量插件：将所有「文件（Attachment）」类型自定义字段中的图片直接渲染为缩略图预览，非图片文件保持官方默认下载链接。

## 功能特性

- **全图片格式可预览**：支持 `jpg / jpeg / jpe / jfif / png / gif / bmp / webp / avif / svg / ico / tif / tiff / heic / heif` 以及任意 `image/*` MIME 类型附件。支持缩略图时优先走 Redmine 原生缩略图缓存；不支持缩略图或未开启全局缩略图时，自动回退直出原图预览。
- **详情页与列表页尺寸隔离**：详情页默认最大 `160px`，问题列表页默认最大高度 `40px`，不撑乱表格行高。
- **内置零依赖 Lightbox**：同时支持自定义字段预览图与底部附件区域（`.attachments .thumbnails`）缩略图点击弹窗查看大图与一键下载，支持多图左右切换（点击按钮或方向键 `←` / `→`）、按 `ESC` 或点击遮罩关闭（两者均可在插件设置中独立开关）。
- **后台可视化配置**：在「管理 -> 插件 -> Redmine Custom Field Image Preview -> 配置」中可调整预览尺寸、是否显示文件名下载链接、是否开启弹窗预览。

## 安装与部署（Docker）

在 `docker-compose.yml` 中挂载本目录到容器内插件路径：

```yaml
services:
  redmine:
    volumes:
      - /opt/disk/projects/redmine_cf_image_preview:/usr/src/redmine/plugins/redmine_cf_image_preview
```

重启容器使插件生效（本插件无数据库迁移和额外 Gem 依赖）：

```bash
docker compose restart redmine
```

## 验证命令

```bash
docker compose exec redmine bundle exec rake zeitwerk:check
```
