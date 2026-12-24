import json
import os
from pathlib import Path
from xml.etree import ElementTree


def lint_result(backend_reports, frontend_reports):
    checkstyle = backend_reports / "checkstyle-result.xml"
    eslint = frontend_reports / "eslint.json"
    reports = []
    if checkstyle.is_file():
        reports.append(f"Checkstyle — {len(ElementTree.parse(checkstyle).findall('.//error'))}")
    if eslint.is_file():
        entries = json.loads(eslint.read_text(encoding="utf-8"))
        violations = sum(entry["errorCount"] + entry["warningCount"] for entry in entries)
        reports.append(f"ESLint — {violations}")
    if len(reports) < 2:
        reports.append("не все отчёты доступны")
    return ", ".join(reports)


def test_result(backend_reports, frontend_reports):
    backend_xml = list(backend_reports.glob("surefire-reports/TEST-*.xml"))
    frontend_xml = frontend_reports / "junit.xml"
    browser_xml = frontend_reports / "browser-junit.xml"
    executed = passed = 0
    for path in [*backend_xml, frontend_xml, browser_xml]:
        if not path.is_file():
            continue
        for suite in ElementTree.parse(path).iter("testsuite"):
            if suite.find("testsuite") is None:
                total = int(suite.get("tests", 0)) - int(suite.get("skipped", 0))
                executed += total
                passed += total - int(suite.get("failures", 0)) - int(suite.get("errors", 0))
    if not executed:
        return "Нет результатов тестов"
    percentage = f"{100 * passed / executed:.1f}".removesuffix(".0").replace(".", ",")
    result = f"{passed} из {executed} ({percentage} %)"
    if not backend_xml or not frontend_xml.is_file() or not browser_xml.is_file():
        result += ", доступна часть отчётов"
    return result


def build_result():
    statuses = {
        "success": "успешно",
        "failure": "ошибка",
        "skipped": "пропущено",
        "cancelled": "отменено",
    }
    backend = os.getenv("BACKEND_BUILD", "")
    frontend = os.getenv("FRONTEND_BUILD", "")
    passed = (backend == "success") + (frontend == "success")
    return (
        f"{passed} из 2, сервер — {statuses.get(backend, 'нет данных')}, "
        f"клиент — {statuses.get(frontend, 'нет данных')}"
    )


def checks_duration():
    timestamps = [
        os.getenv(name, "").partition(":")
        for name in ("BACKEND_STARTED", "BACKEND_FINISHED", "FRONTEND_STARTED", "FRONTEND_FINISHED")
    ]
    attempt = os.environ["GITHUB_RUN_ATTEMPT"]
    if any(recorded_attempt != attempt or not epoch.isdecimal() for recorded_attempt, _, epoch in timestamps):
        return "Нет замера для обоих заданий в этом запуске"
    backend_start, backend_end, frontend_start, frontend_end = [int(epoch) for _, _, epoch in timestamps]
    minutes, seconds = divmod(max(backend_end, frontend_end) - min(backend_start, frontend_start), 60)
    return f"{minutes} мин {seconds} с"


def main():
    reports = Path("quality-reports")
    backend = reports / "eventtracker-backend-reports"
    frontend = reports / "eventtracker-frontend-report"
    commit_cases = os.getenv("COMMIT_CASES_PASSED")
    commit_result = f"{commit_cases} из 2 по ожиданиям" if commit_cases else "Нет результатов"
    rows = (
        ("Нарушения правил статического анализа", "Качество кода", "Checkstyle и ESLint", lint_result(backend, frontend)),
        ("Доля успешных тестов", "Тесты", "XML-отчёты JUnit, Vitest и Playwright", test_result(backend, frontend)),
        ("Успешные сборки", "Сборка", "Maven verify и npm run build", build_result()),
        ("Проверка формата коммита", "Процесс разработки", "Два контрольных сообщения для Git-хука", commit_result),
        ("Длительность проверок", "CI/CD", "От первого шага до выгрузки отчётов обоих заданий", checks_duration()),
    )
    with Path(os.environ["GITHUB_STEP_SUMMARY"]).open("a", encoding="utf-8") as summary:
        summary.write("## Метрики качества EventTracker\n\n")
        summary.write("| № | Наименование метрики | Категория | Как измеряется | Результат |\n")
        summary.write("| --- | --- | --- | --- | --- |\n")
        for number, row in enumerate(rows, start=1):
            summary.write(f"| {number} | {' | '.join(row)} |\n")
        summary.write("\nПолная длительность прогона указана в поле **Total duration**.\n")


if __name__ == "__main__":
    main()
