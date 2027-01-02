"""Posts fk-verify's result as one pull request comment that each later run edits. Runs on the worker, which has Python but not Node."""
import json
import os
import subprocess
import sys
import xml.etree.ElementTree as ET
from itertools import count
from pathlib import Path
from urllib.request import Request, urlopen

MARKER = "<!-- fk-verify -->"
REPO = "/repos/idontchop/fk-cpp"
LIMIT = 10


def first_line(text, limit=240):
	line = next(iter((text or "").strip().splitlines()), "")
	return "".join(c if c.isprintable() else " " for c in line).strip()[:limit]


def read_tests(path):
	"""Returns every test, and a line for each that failed."""
	# A run stopped during the tests leaves the file missing or cut short.
	try: cases = list(ET.parse(path).getroot().iter("testcase"))
	except (FileNotFoundError, ET.ParseError): cases = []
	problems = [(case, case.find("failure")) for case in cases if case.find("failure") is not None]
	return cases, [f"{first_line(case.get('name'), 120)}: {first_line(problem.get('message') or problem.text)}" for case, problem in problems]


def log_errors(path):
	lines = path.read_text(encoding="utf-8", errors="replace").splitlines() if path.exists() else []
	return [first_line(line) for line in lines if line.startswith(("FAIL ", "ERROR", "npm error", "Error"))]


def summarize(build, sha, result, duration_ms, root=Path("."), docs_only=False):
	"""Lines are indented, which makes them code, so a test's name can't add links or mentions."""
	minutes, seconds = divmod(duration_ms // 1000, 60)
	duration = f"{minutes} min {seconds} s" if minutes else f"{seconds} s"
	start = f"{MARKER}\n`fk-verify #{build}` {'passed' if result == 'SUCCESS' else 'failed' if result == 'FAILURE' else result.lower()} on `{sha[:7]}`"
	if docs_only and result == "SUCCESS": return f"{start}: only Markdown changed, tests not run, in {duration}."
	cases, failed = read_tests(root / "junit.xml")
	skipped = sum(case.find("skipped") is not None for case in cases)
	summary = f"{start}: {len(cases)} tests, {len(failed)} failed, {skipped} skipped, in {duration}."
	if result == "SUCCESS": return summary
	problems = failed or log_errors(root / "verify.log") or ["No error line found. See the build's log in Jenkins."]
	more = [f"and {len(problems) - LIMIT} more"] if len(problems) > LIMIT else []
	return f"{summary}\n\n" + "\n".join([f"    {line}" for line in problems[:LIMIT]] + more)


def github(path, token, method="GET", body=None):
	headers = {"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json", "Content-Type": "application/json"}
	data = None if body is None else json.dumps(body).encode()
	with urlopen(Request(f"https://api.github.com{path}", data=data, headers=headers, method=method), timeout=30) as response:
		return json.loads(response.read())


def comments(pr, token, api):
	for page in count(1):
		items = api(f"{REPO}/issues/{pr}/comments?per_page=100&page={page}", token)
		yield from items
		if len(items) < 100: return


def upsert(pr, text, token, api=github):
	"""Anyone can comment here, so only a marked comment by this token's own account is edited."""
	login = api("/user", token)["login"]
	mine = next((c for c in comments(pr, token, api) if c["body"].startswith(MARKER) and c["user"]["login"] == login), None)
	if mine: api(f"{REPO}/issues/comments/{mine['id']}", token, "PATCH", {"body": text})
	else: api(f"{REPO}/issues/{pr}/comments", token, "POST", {"body": text})


def main():
	pr, token = os.environ["CHANGE_ID"], os.environ["GITHUB_TOKEN"]
	head = github(f"{REPO}/pulls/{pr}", token)["head"]["sha"]
	# Jenkins tests the pull request merged into master, so its head is this commit or one of its parents.
	if head not in subprocess.check_output(["git", "rev-list", "--parents", "-n", "1", "HEAD"], text=True).split():
		print("The pull request has a newer commit, so a newer run will comment")
		return
	upsert(pr, summarize(os.environ["BUILD_NUMBER"], head, os.environ["BUILD_RESULT"], int(os.environ["BUILD_DURATION_MS"]), docs_only=os.environ.get("DOCS_ONLY") == "true"), token)


if __name__ == "__main__":
	sys.exit(main())
