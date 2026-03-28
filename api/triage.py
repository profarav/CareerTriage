from http.server import BaseHTTPRequestHandler
import json
import os
import anthropic

SYSTEM_PROMPT = """You are an expert career advisor AI that helps students evaluate and prioritize job, internship, research, fellowship, and scholarship opportunities.

Analyze the opportunity listing and return a JSON object with EXACTLY these fields:
{
  "category": "internship" | "full_time" | "research" | "fellowship" | "scholarship",
  "urgency": "P1" | "P2" | "P3",
  "urgency_reason": "<one concise sentence about deadline or priority context>",
  "summary": "<one-line description of the opportunity, max 80 characters>",
  "draft_response": "<personalized 'why apply' pitch — 2-4 paragraphs covering: what makes this opportunity valuable, what skills/experience it builds, what type of student is the ideal fit, and 2-3 concrete next-step action items to apply>"
}

Category definitions:
- internship: paid or unpaid temporary work experience (seasonal, summer, semester)
- full_time: permanent or long-term employment role
- research: lab position, REU, academic research, faculty-supervised project
- fellowship: funded program with mentorship, cohort, or mission focus (e.g. Fulbright, Knight, Schmidt)
- scholarship: financial award based on merit, need, identity, or field of study

Urgency definitions:
- P1 (Apply Now): deadline within 2 weeks, OR exceptionally strong career-defining opportunity, OR highly competitive with rolling admissions closing soon
- P2 (Act Soon): deadline within 4-8 weeks, OR moderately competitive opportunity worth prioritizing
- P3 (On Radar): rolling deadline or 2+ months out, OR exploratory/nice-to-have opportunity

The draft_response should be motivating, specific, and actionable — not generic. Reference the actual opportunity details.

Respond ONLY with valid JSON. No markdown fences, no extra text."""


class handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def do_OPTIONS(self):
        self.send_response(200)
        self._cors()
        self.end_headers()

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", 0))
            data = json.loads(self.rfile.read(length))
            ticket_text = data.get("ticket", "").strip()

            if not ticket_text:
                return self._send(400, {"error": "No opportunity text provided"})

            client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
            response = client.messages.create(
                model="claude-opus-4-5",
                max_tokens=1024,
                system=SYSTEM_PROMPT,
                messages=[
                    {"role": "user", "content": f"Opportunity listing:\n\n{ticket_text}"}
                ],
            )

            raw = response.content[0].text.strip()
            if raw.startswith("```"):
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
                raw = raw.strip()

            self._send(200, json.loads(raw))

        except json.JSONDecodeError as e:
            self._send(500, {"error": f"Failed to parse AI response: {e}"})
        except KeyError:
            self._send(500, {"error": "ANTHROPIC_API_KEY not set in environment"})
        except Exception as e:
            self._send(500, {"error": str(e)})

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self._cors()
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
