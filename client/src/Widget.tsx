import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { widgetId } from "./spaceTarget";
import { List, WidgetFrame } from "./widget-kit";

function pad(n: number) { return String(n).padStart(2, "0"); }

export function Widget() {
  const stateQ = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const now = new Date();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const day = stateQ.data?.days.find((d) => d.date === today);
  const items = [
    { id: "morning", title: "早禱", done: day?.morningDone === 1, detail: day?.morningAt || undefined },
    { id: "reading", title: "讀經＋札記", done: day?.readingDone === 1, detail: day?.readingRef || undefined },
    { id: "midday", title: "午禱", done: day?.middayDone === 1, detail: day?.middayAt || undefined },
    { id: "evening", title: "晚禱", done: day?.eveningDone === 1, detail: day?.eveningAt || undefined },
    { id: "gratitude", title: "感恩事項", done: !!day?.gratitude.trim(), detail: day?.gratitudeShared === 1 ? "已分享" : undefined },
  ];
  const doneCount = items.filter((i) => i.done).length;
  return (
    <WidgetFrame>
      <div data-widget={widgetId ?? "default"} style={{ display: "contents" }}>
        <List
          title="今日靈修"
          tag={`${doneCount}/5`}
          items={items}
          empty="今日未開始，撳入嚟做早禱啦"
        />
      </div>
    </WidgetFrame>
  );
}
