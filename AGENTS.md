# AGENTS.md

## Project Shape
- Single Angular 21 app at the repo root (standalone components, no NgModules).
- App entrypoint is `src/main.ts`; it bootstraps `AppComponent` with `appConfig`.
- `src/app/app.config.ts` provides `provideZoneChangeDetection({ eventCoalescing: true })`, the router, `provideHttpClient(withInterceptors([authInterceptor]))` and the service worker.
- `src/app/app.routes.ts` is the route map (all pages are lazy loaded).
- `LayoutComponent` lives at `src/app/shared/components/layout/layout.component.ts` and wraps the routes that show the sidebar.
- `authGuard` sends unauthenticated users to `/login`; `adminGuard` sends non-admins to `/mapa`; `superadminGuard` protects `/superadmin`.

## Conventions (keep them when editing)
- **Change detection:** every component uses `changeDetection: ChangeDetectionStrategy.OnPush`.
- **State:** any field shown in the template that changes asynchronously (HTTP responses, timers, modal/SweetAlert results) must be a `signal()`. Derived values use `computed()`. Do not mutate a signal's object/array in place: use `.set()` / `.update(o => ({ ...o, prop }))`.
- Getters that depend on plain (non-signal) fields, e.g. `ngModel`-bound filters, stay as getters: a `computed()` would not see those changes.
- Use `afterNextRender()` (not `setTimeout`) when code needs the DOM that a signal change just rendered (charts, scroll).
- **DI:** use `inject()`; templates use `@if` / `@for` (always `track` by id, or `$index`).
- Long-lived subscriptions use `takeUntilDestroyed()` or `toSignal()`. Search inputs use `debounceTime` + cancel the previous request.
- **Auth:** the backend sets httpOnly cookies (`accessToken`, `refreshToken`). The frontend never stores or reads tokens; `localStorage['sesion']` only holds UI data (id, rol, id_cementerio). The interceptor sends `withCredentials` and the anti-CSRF header `X-Requested-With`.
- Heavy libraries used on demand are imported dynamically (e.g. `await import('xlsx')`).
- **Auditoría:** every data change is logged by PostgreSQL triggers (backend `migrations/2026-12-08-auditoria.sql`); the frontend page is `/auditoria` (`features/admin/pages/auditoria`). Nothing to do in new code, except: backend routes that use multer must wrap it with `preservarContexto()` so the change keeps its user.

## Commands
- `npm install`
- `npm start` or `ng serve`
- `npm run build` or `ng build`
- `npm run watch` for `ng build --watch --configuration development`
- `npm test` or `ng test` (Karma + Chrome). Common test providers live in `src/testing/proveedores-test.ts`.

## Build / Test Notes
- Production builds output to `dist/cementerio-app`.
- `angular.json` uses `src/assets` and `public/` as build assets.
- **Styles: Tailwind CSS v4** (no Bootstrap). Configured CSS-first in `src/styles.css` (`@theme`, `@layer components`) + `.postcssrc.json`. Bootstrap Icons (`bi bi-*`) stay as the icon font. The Inter font is loaded from `index.html`.
- Brand color is `--color-cementerio`; `CementerioService.aplicarTema()` changes it at runtime, so use `bg-cementerio`, `text-cementerio`, `bg-cementerio/10`, `bg-cementerio-oscuro`... instead of hard-coded greens.
- Reuse the design-system classes from `styles.css` before writing new utilities: `page`, `page-header`, `page-title`, `card`, `card-header`, `card-body`, `stat-card`, `btn` + `btn-primary|secondary|outline|ghost|danger|success` (`btn-sm`, `btn-icon`), `label`, `input`, `select`, `textarea`, `input-icon`, `badge-*`, `codigo`, `table-app`, `tabs`/`tab`/`tab-activo`, `alert-*`, `skeleton`, `empty-state`, `modal-header|body|footer`, `btn-close`.
- Component `.css` files are intentionally empty; style with Tailwind classes in the template (the map keeps its own CSS).
- **Modals:** `ModalService` / `ModalActivo` in `src/app/core/modal/modal.service.ts` (built on `@angular/cdk/dialog`). Same API as the old NgbModal: `open(Comp, { size })`, `componentInstance`, `result` (close resolves, dismiss rejects).
- Polyfills: `zone.js` and `@angular/localize/init`.
- Production build replaces `src/environments/environment.development.ts` with `src/environments/environment.ts`.
- Node: Angular 21 supports Node 20.19+; Angular 22 requires Node 22.22+/24.15+.

## Editing Notes
- Keep route and guard changes consistent with the auth/admin flow.
