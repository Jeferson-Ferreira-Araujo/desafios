# Lives — transmitir enquanto faz o desafio

Usuários abrem um **live** enquanto fazem um desafio; a comunidade assiste num
feed vertical estilo "For You" (deslize pra cima = próximo live). Attach a um
desafio mantém a feature dentro do propósito do app: você vê alguém **fazendo**
de verdade e é puxado a fazer também.

## O que roda HOJE (Expo Go, sem código nativo)

| Parte | Como |
|---|---|
| Descoberta ("quem está ao vivo") | `select` em `live_sessions` + rail em Início/Comunidade |
| Feed vertical For You | `app/live/index.tsx` — `FlatList` paginado full-screen |
| Contagem de espectadores | RPC `live_heartbeat` (upsert em `live_viewers`, limpa stale, recalcula) + `UPDATE` da linha via Realtime |
| Chat ao vivo | `live_messages` INSERT → Realtime `postgres_changes` |
| Reações flutuantes | Realtime **broadcast** (efêmero, sem gravar no banco) |
| "o host encerrou" | `live_sessions.status` UPDATE via Realtime |
| Prévia da própria câmera (quem transmite) | `expo-camera` `CameraView` — **funciona no Expo Go** |
| Entrar no desafio direto da live | botão no overlay do viewer |

Sem Supabase (`EXPO_PUBLIC_USE_SUPABASE=false`, padrão) tudo isso é **simulado**
pelo `localLiveClient` (lives fake, bots que comentam e reagem, contador que
oscila) — 100% demoável offline.

## O que precisa de um dev build

**O vídeo do host para os espectadores.** Broadcast/playback ao vivo exige WebRTC
ou um SDK de provedor, que são módulos nativos:

- **LiveKit** (open source, self-host ou cloud) — recomendado
- **Mux Real-Time** / **Agora** / **100ms** — SaaS

### Ponto de integração

`src/features/live/LiveVideoSurface.tsx` é o **único** lugar com vídeo:

```tsx
// role === 'viewer'  → hoje: placeholder com avatar pulsando
// role === 'host'     → hoje: CameraView (prévia local)
```

1. `npx expo install @livekit/react-native @livekit/react-native-webrtc` (dev build).
2. Setar `EXPO_PUBLIC_LIVE_VIDEO_PROVIDER=livekit` → `LIVE_VIDEO_ENABLED` liga.
3. No `LiveVideoSurface`:
   - host: publicar a track no room `live:{sessionId}`;
   - viewer: assinar e renderizar `<VideoTrack>`.
4. Preencher `live_sessions.provider` / `provider_room` ao criar (server ou client).
5. Token de acesso ao room: uma Edge Function que assina JWT do LiveKit a partir
   do `auth.uid()` + `session_id` (host = publisher, resto = subscriber).

Nada mais na feature muda — chat, presença, reações e navegação continuam iguais.

## Modelo de dados (migration `06_live_sessions`)

- **`live_sessions`** — `host_id`, `challenge_id?`, `title?`, `status`
  (`live`/`ended`), `viewer_count`, `peak_viewers`, `provider*`. Índice único
  parcial `live_one_active_per_host` → 1 transmissão ativa por pessoa.
- **`live_viewers`** — `(session_id, user_id, last_seen)`, escrito só pela RPC.
- **`live_messages`** — chat, `body` ≤ 500 chars.
- RLS: sessions e messages são leitura pública; escrita só do dono
  (`host_id` / `user_id` = `auth.uid()`).
- RPCs `SECURITY DEFINER`: `live_heartbeat(session_id) → int`,
  `end_live(session_id) → void`.
- `live_sessions` e `live_messages` estão na publication `supabase_realtime`.

## Arquivos

```
src/features/live/
  types.ts               LiveSession · LiveMessage · LiveClient · LiveConnection
  liveClient.ts           seletor local/supabase (mesmo switch do repository)
  localLiveClient.ts      simulação offline
  supabaseLiveClient.ts   Realtime (channels, broadcast, heartbeat)
  LiveVideoSurface.tsx    ⭐ o seam de vídeo (camera / placeholder / provider)
  LiveViewer.tsx          tela de quem assiste (overlays, chat, reações)
  FloatingReactions.tsx   emojis subindo
  LiveRail.tsx            "Ao vivo agora" (Início + Comunidade)
src/store/live.ts         broadcastingId (não persistido)
app/live/
  index.tsx               For You vertical
  start.tsx               configurar e iniciar transmissão
  broadcast.tsx           tela de quem transmite
```

## Riscos / decisões

- **Fora do propósito?** Mitigado exigindo attach a um desafio e enquadrando como
  "faça junto", não "assista passivamente". Revisar com uso real.
- **Moderação** — live + chat = superfície de abuso. Antes de abrir de verdade:
  reportar/encerrar live, banir do chat, palavrão-filter, limite de idade/lives
  por reputação. Nada disso está no MVP.
- **Custo de vídeo** — LiveKit self-host é barato em CPU mas usa banda; SaaS cobra
  por minuto-espectador. Só ligar o provider depois de validar que as pessoas
  abrem e assistem lives.
- **Bateria/dados do host** — transmitir vídeo é pesado; avisar e permitir
  "só áudio" no futuro.
