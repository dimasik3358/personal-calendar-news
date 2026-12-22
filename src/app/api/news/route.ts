import { NextRequest, NextResponse } from "next/server";
import { fetchLiveNews } from "@/infrastructure/rssFetcher";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "1";
  const simulateError = searchParams.get("simulateError") === "1";

  if (simulateError) {
    return NextResponse.json(
      {
        error: "Симуляция сбоя источников новостей (режим проверки обработки ошибок).",
        failedSources: [],
      },
      { status: 503 },
    );
  }

  try {
    const payload = await fetchLiveNews(forceRefresh);

    if (payload.items.length === 0) {
      return NextResponse.json(
        {
          error:
            "Не удалось загрузить новости ни из одного RSS-источника. Проверьте подключение к сети и попробуйте повторить.",
          failedSources: payload.failedSources,
        },
        { status: 503 },
      );
    }

    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Неизвестная ошибка сервера";
    return NextResponse.json(
      {
        error: `Ошибка при обращении к RSS-источникам: ${message}`,
        failedSources: [],
      },
      { status: 503 },
    );
  }
}
