import { AppEvents, RNPlugin, WidgetLocation } from '@remnote/plugin-sdk';
import type { OpenOverflow } from './cardActions';

// RemNote registers a fixed outer frame. The actual menu may be narrower
// because the inline menu is limited to the width between the tile insets.
export const menuWidth = 210;
export const settingsWidth = 238;

export function floatingMenu(plugin: RNPlugin): OpenOverflow {
  return (panel, items, done, settings) => {
    let id: string | undefined;
    let stopped = false;
    let check = 0;
    const width = () => panel.getBoundingClientRect().width;
    const resize = new ResizeObserver(() => {
      if (id && !stopped) void plugin.messaging.broadcast({
        type: 'gallery-menu-width', id, width: width(),
      }).catch(cleanup);
    });
    const cleanup = () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timeout);
      window.clearTimeout(check);
      resize.disconnect();
      delete panel.dataset.floating;
      plugin.event.removeListener(AppEvents.MessageBroadcast, undefined, receive);
      if (id) void plugin.window.closeFloatingWidget(id).catch(() => {});
    };
    const receive = ({ message }: any) => {
      if (!id || stopped || message?.id !== id) return;
      if (message.type === 'gallery-menu-ready') {
        void plugin.messaging.broadcast({ type: 'gallery-menu-items', id, items, settings, width: width() }).catch(cleanup);
        resize.observe(panel);
      } else if (message.type === 'gallery-menu-visible') {
        window.clearTimeout(timeout);
      } else if (message.type === 'gallery-menu-select') {
        const action = items.filter(item => !item.disabled)
          .flatMap(item => item.choices ?? [item]).find(item => item.id === message.action);
        cleanup();
        done(settings ? message.action : action?.id, message.size);
      }
    };
    panel.dataset.floating = 'true';
    const timeout = window.setTimeout(cleanup, 3000);
    plugin.event.addListener(AppEvents.MessageBroadcast, undefined, receive);
    async function start() {
      const ctx = await plugin.widget.getWidgetContext<WidgetLocation.UnderRemEditor>();
      const instance = Number(ctx.widgetInstanceId);
      if (!Number.isFinite(instance)) return cleanup();
      async function position() {
        const frame = await plugin.widget.getDimensions(instance);
        const anchor = settings ? panel.closest('.gallery-actions') : panel.parentElement;
        const button = anchor?.getBoundingClientRect();
        if (!button || !frame || !Number.isFinite(frame.left) || !Number.isFinite(frame.top))
          throw Error('Keine Widgetposition');
        return {
          left: Math.round(frame.left + (settings ? button.right - settingsWidth : panel.getBoundingClientRect().right - menuWidth)),
          top: Math.round(frame.top + button.bottom + (settings ? 5 : 4)),
        };
      }
      let last = await position();
      if (stopped) return;
      id = await plugin.window.openFloatingWidget(settings ? 'galeriemenue' : 'kachelmenue', last, undefined, true);
      if (!id) return cleanup();
      if (stopped) return plugin.window.closeFloatingWidget(id);
      // RemNote places floating widgets in window coordinates. Track editor
      // scroll and notice when the host dismisses the menu on an outside click.
      async function follow() {
        if (stopped || !id) return;
        if (!await plugin.window.isFloatingWidgetOpen(id)) {
          if (!stopped) { cleanup(); done(); }
          return;
        }
        const next = await position();
        if (stopped) return;
        if (next.top !== last.top || next.left !== last.left) {
          await plugin.window.setFloatingWidgetPosition(id, next);
          last = next;
        }
        check = window.setTimeout(() => follow().catch(cleanup), 120);
      }
      check = window.setTimeout(() => follow().catch(cleanup), 200);
    }
    void start().catch(cleanup);
    return cleanup;
  };
}
