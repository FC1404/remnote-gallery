import { AppEvents, RNPlugin, WidgetLocation } from '@remnote/plugin-sdk';
import { OpenPreview, previewBox, PreviewBox } from './HoverPreview';

// Keep image data in the document. Only the card ID and dimensions cross widget boundaries.
export function floatingPreview(plugin: RNPlugin): OpenPreview {
  return (target, fallback) => {
    let stopped = false;
    let id: string | undefined;
    let box: PreviewBox;
    let check = 0;
    const close = () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timeout);
      window.clearTimeout(check);
      plugin.event.removeListener(AppEvents.MessageBroadcast, undefined, receive);
      if (id) void plugin.window.closeFloatingWidget(id).catch(() => {});
    };
    const fail = () => {
      if (stopped) return;
      close();
      fallback();
    };
    const receive = ({ message }: any) => {
      if (stopped || !id || message?.id !== id) return;
      if (message.type === 'gallery-preview-ready') {
        void plugin.messaging.broadcast({ type: 'gallery-preview-card', id, cardId: target.id,
          width: box.width, height: box.height }).catch(fail);
      } else if (message.type === 'gallery-preview-visible') window.clearTimeout(timeout);
      else if (message.type === 'gallery-preview-dismiss') close();
    };
    const timeout = window.setTimeout(fail, 4000);
    plugin.event.addListener(AppEvents.MessageBroadcast, undefined, receive);
    async function start() {
      const ctx = await plugin.widget.getWidgetContext<WidgetLocation.UnderRemEditor>();
      const instance = Number(ctx.widgetInstanceId);
      if (!Number.isFinite(instance)) return fail();
      const frame = await plugin.widget.getDimensions(instance);
      if (stopped) return;
      if (!frame || !Number.isFinite(frame.right) || !Number.isFinite(frame.top)) return fail();
      box = previewBox(target, frame);
      id = await plugin.window.openFloatingWidget('bildvorschau',
        { left: box.left - 8, top: box.top - 8 }, undefined, true);
      if (!id) return fail();
      if (stopped) return plugin.window.closeFloatingWidget(id);
      // The editor can scroll without a scroll event inside the gallery iframe.
      async function follow() {
        if (stopped || !id) return;
        const next = await plugin.widget.getDimensions(instance);
        if (stopped) return;
        if (!next || next.top !== frame.top || next.left !== frame.left || next.width !== frame.width ||
            !target.button.matches(':hover') || !await plugin.window.isFloatingWidgetOpen(id)) return close();
        if (!stopped) check = window.setTimeout(() => follow().catch(close), 180);
      }
      check = window.setTimeout(() => follow().catch(close), 200);
    }
    void start().catch(fail);
    return close;
  };
}
