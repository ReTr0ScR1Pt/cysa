import { readFileSync, writeFileSync } from 'fs';

const text = readFileSync('/tmp/claude-1000/-mnt-other-CySA/51dde42d-efad-4d14-8ee5-c2bbc72751ab/scratchpad/cysa_full.txt', 'utf-8');

const lines = text.split('\n');
const questions = [];
let currentQuestion = null;
let collectingQuestion = false;
let collectingOptions = false;
let questionText = '';
let optionBuffer = '';
let currentOption = '';

// CySA+ CS0-003 Domain mapping based on content keywords
const domainKeywords = {
	'Security Operations': [
		'SIEM', 'SOAR', 'SOC', 'alert', 'log', 'monitoring', 'detection', 'EDR', 'XDR',
		'threat intelligence', 'IoC', 'indicator', 'beacon', 'C2', 'command and control',
		'malware', 'ransomware', 'phishing', 'social engineering', 'attack framework',
		'MITRE', 'Kill Chain', 'TTP', 'automation', 'playbook', 'scripting', 'shell',
		'PowerShell', 'Python', 'API', 'DNS', 'proxy', 'firewall', 'IDS', 'IPS',
		'network traffic', 'packet', 'Wireshark', 'pcap', 'baseline', 'anomaly'
	],
	'Vulnerability Management': [
		'vulnerability', 'CVE', 'CVSS', 'patch', 'remediation', 'scan', 'scanner',
		'penetration test', 'pentest', 'exploit', 'zero-day', 'assessment', 'risk score',
		'severity', 'critical', 'XSS', 'SQL injection', 'injection', 'buffer overflow',
		'input validation', 'OWASP', 'web application', 'code review', 'SDLC', 'CI/CD',
		'configuration', 'hardening', 'compliance', 'audit', 'asset management'
	],
	'Incident Response': [
		'incident', 'response', 'CSIRT', 'forensic', 'evidence', 'chain of custody',
		'containment', 'eradication', 'recovery', 'lessons learned', 'post-incident',
		'investigation', 'analysis', 'artifact', 'memory', 'disk image', 'volatile',
		'triage', 'escalation', 'notification', 'communication', 'stakeholder',
		'business continuity', 'disaster recovery', 'backup', 'restore', 'isolate'
	],
	'Reporting and Communication': [
		'report', 'executive', 'brief', 'stakeholder', 'communication', 'documentation',
		'metric', 'KPI', 'SLA', 'compliance', 'regulatory', 'PCI', 'HIPAA', 'GDPR',
		'risk assessment', 'business impact', 'recommendation', 'presentation',
		'audience', 'technical', 'non-technical', 'summary', 'findings'
	]
};

function categorizeDomain(questionText) {
	const lowerText = questionText.toLowerCase();
	const scores = {};

	for (const [domain, keywords] of Object.entries(domainKeywords)) {
		scores[domain] = keywords.filter(kw => lowerText.includes(kw.toLowerCase())).length;
	}

	const maxScore = Math.max(...Object.values(scores));
	if (maxScore === 0) return 'Security Operations'; // Default

	return Object.entries(scores).find(([_, score]) => score === maxScore)?.[0] || 'Security Operations';
}

for (let i = 0; i < lines.length; i++) {
	const line = lines[i].trim();

	// Skip page headers/footers
	if (line.includes('ExamTopics') || line.includes('examtopics.com') ||
		line.match(/^\d+\/\d+$/) || line.match(/^\d+\/\d+\/\d+/) ||
		line === '' || line === 'Topic 1' || line.includes('Page')) {
		continue;
	}

	// Detect new question
	const questionMatch = line.match(/^Question #(\d+)$/);
	if (questionMatch) {
		// Save previous question
		if (currentQuestion && currentQuestion.text) {
			currentQuestion.domain = categorizeDomain(currentQuestion.text);
			questions.push(currentQuestion);
		}

		currentQuestion = {
			id: parseInt(questionMatch[1]),
			text: '',
			options: [],
			correctAnswer: '',
			communityVote: ''
		};
		collectingQuestion = true;
		collectingOptions = false;
		questionText = '';
		continue;
	}

	// Detect option start
	const optionMatch = line.match(/^([A-F])\.\s*(.*)$/);
	if (optionMatch && currentQuestion) {
		collectingQuestion = false;
		if (!collectingOptions) {
			currentQuestion.text = questionText.trim();
			collectingOptions = true;
		}

		// Save previous option if exists
		if (currentOption && optionBuffer) {
			currentQuestion.options.push({
				letter: currentOption,
				text: optionBuffer.trim()
			});
		}

		currentOption = optionMatch[1];
		optionBuffer = optionMatch[2];
		continue;
	}

	// Detect correct answer
	const answerMatch = line.match(/^Correct Answer:\s*([A-F]+)$/);
	if (answerMatch && currentQuestion) {
		// Save last option
		if (currentOption && optionBuffer) {
			currentQuestion.options.push({
				letter: currentOption,
				text: optionBuffer.trim()
			});
			currentOption = '';
			optionBuffer = '';
		}

		currentQuestion.correctAnswer = answerMatch[1];
		collectingOptions = false;
		continue;
	}

	// Detect community vote
	const voteMatch = line.match(/^([A-F]+)\s*\((\d+%)\)$/);
	if (voteMatch && currentQuestion && !currentQuestion.communityVote) {
		currentQuestion.communityVote = `${voteMatch[1]} (${voteMatch[2]})`;
		continue;
	}

	// Skip "Most Voted" labels
	if (line === 'Most Voted' || line === 'Community vote distribution' ||
		line === 'Vote an answer' || line === 'Other' || line.match(/^\d+%$/)) {
		continue;
	}

	// Collect question text
	if (collectingQuestion && currentQuestion) {
		questionText += ' ' + line;
	}

	// Collect option text
	if (collectingOptions && currentOption) {
		optionBuffer += ' ' + line;
	}
}

// Save last question
if (currentQuestion && currentQuestion.text) {
	currentQuestion.domain = categorizeDomain(currentQuestion.text);
	questions.push(currentQuestion);
}

// Clean up questions
const cleanedQuestions = questions.map(q => ({
	...q,
	text: q.text.replace(/\s+/g, ' ').trim(),
	options: q.options.map(o => ({
		...o,
		text: o.text.replace(/\s+/g, ' ').trim()
	}))
})).filter(q => q.options.length > 0 && q.text.length > 10);

// Group by domain
const domains = {};
for (const q of cleanedQuestions) {
	if (!domains[q.domain]) {
		domains[q.domain] = [];
	}
	domains[q.domain].push(q);
}

// Create output
const output = {
	totalQuestions: cleanedQuestions.length,
	domains: Object.entries(domains).map(([name, qs]) => ({
		name,
		slug: name.toLowerCase().replace(/\s+/g, '-'),
		questions: qs.map((q, i) => ({ ...q, domainIndex: i + 1 })),
		count: qs.length
	}))
};

console.log(`Parsed ${cleanedQuestions.length} questions`);
console.log('Domains:');
for (const d of output.domains) {
	console.log(`  - ${d.name}: ${d.count} questions`);
}

writeFileSync('./src/lib/questions.json', JSON.stringify(output, null, 2));
console.log('\\nSaved to src/lib/questions.json');
