# Vue.js開発環境セットアップ手順

`.devcontainer/docker-compose.override.yml` でVite開発サーバー用のポート(5173)を公開する設定を追加済み。再ビルド後は以下の手順でVueプロジェクトを立ち上げる。

## 1. ポート公開の確認(ホスト側)

```
docker compose ps
```

`app` サービスに `0.0.0.0:5173->5173/tcp` と表示されていることを確認する。

## 2. コンテナに入る

```
docker compose exec app bash
```

Claude Codeがコンテナ内で自動起動する構成であれば、いつも通りセッションを開始すればよい。

## 3. Vueプロジェクトの作成(コンテナ内、`/workspace` で)

```
npm create vue@latest
```

プロジェクト名、TypeScript、Router、Pinia、ESLintなどの質問に順番に回答する。

## 4. 依存関係のインストール

生成されたディレクトリに `cd` してから:

```
npm install
```

## 5. 開発サーバーの起動(`--host` を忘れずに)

```
npm run dev -- --host
```

`--host` を付けないとコンテナ内で `127.0.0.1` のみでリッスンし、ポートを公開していてもホストから繋がらない。

## 6. ブラウザで確認

ホスト側のブラウザで `http://localhost:5173` を開き、Vueのウェルカム画面が表示されれば成功。

## 補足: ホットリロードが効かない場合

bind mount環境(WSL2 + Docker)ではファイル監視がうまく効かないことが稀にある。その場合は `vite.config` 側で以下を試す。

```js
export default {
  server: {
    watch: {
      usePolling: true
    }
  }
}
```
