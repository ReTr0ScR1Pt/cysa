<script lang="ts">
	import { browser } from '$app/environment';
	import questionsData from '$lib/questions.json';

	const { totalQuestions, domains } = questionsData;

	let domainProgress: Record<string, number> = {};

	$: if (browser) {
		for (const domain of domains) {
			const saved = localStorage.getItem(`cysa-progress-${domain.slug}`);
			if (saved) {
				try {
					const parsed = JSON.parse(saved);
					domainProgress[domain.slug] = parsed.length;
				} catch {
					domainProgress[domain.slug] = 0;
				}
			} else {
				domainProgress[domain.slug] = 0;
			}
		}
		domainProgress = domainProgress;
	}

	$: totalCompleted = Object.values(domainProgress).reduce((a, b) => a + b, 0);
	$: overallProgress = totalQuestions > 0 ? Math.round((totalCompleted / totalQuestions) * 100) : 0;
</script>

<svelte:head>
	<title>CySA+ Study Guide | CS0-003</title>
</svelte:head>

<header>
	<h1>CySA+ <span>Study Guide</span></h1>
	<p>CompTIA Cybersecurity Analyst (CS0-003) Exam Preparation</p>
</header>

<div class="stats">
	<div class="stat">
		<span class="stat-label">Total Questions: </span>
		<span class="stat-value">{totalQuestions}</span>
	</div>
	<div class="stat">
		<span class="stat-label">Domains: </span>
		<span class="stat-value">{domains.length}</span>
	</div>
	{#if browser && totalCompleted > 0}
		<div class="stat">
			<span class="stat-label">Overall Progress: </span>
			<span class="stat-value">{totalCompleted}/{totalQuestions} ({overallProgress}%)</span>
		</div>
	{/if}
</div>

{#if browser && totalCompleted > 0}
	<div class="progress-bar-container">
		<div class="progress-bar" style="width: {overallProgress}%"></div>
	</div>
{/if}

<div class="topics-grid">
	{#each domains as domain}
		<a href="/{domain.slug}" class="topic-card">
			<div class="topic-info">
				<h3>{domain.name}</h3>
				<p>Practice questions for {domain.name.toLowerCase()}</p>
				{#if browser && domainProgress[domain.slug] > 0}
					<div class="domain-progress">
						<div class="domain-progress-bar" style="width: {Math.round((domainProgress[domain.slug] / domain.count) * 100)}%"></div>
					</div>
					<span class="domain-progress-text">{domainProgress[domain.slug]}/{domain.count} completed</span>
				{/if}
			</div>
			<div class="topic-count">{domain.count} questions</div>
		</a>
	{/each}
</div>

<div class="exam-info">
	<h2>About the CySA+ Exam</h2>
	<div class="info-grid">
		<div class="info-card">
			<h4>Exam Code</h4>
			<p>CS0-003</p>
		</div>
		<div class="info-card">
			<h4>Questions</h4>
			<p>Max 85 questions</p>
		</div>
		<div class="info-card">
			<h4>Duration</h4>
			<p>165 minutes</p>
		</div>
		<div class="info-card">
			<h4>Passing Score</h4>
			<p>750 (on a scale of 100-900)</p>
		</div>
	</div>
	<div class="domains-breakdown">
		<h3>Domain Breakdown</h3>
		<ul>
			<li><strong>Security Operations (33%)</strong> - Monitoring, analysis, and response</li>
			<li><strong>Vulnerability Management (30%)</strong> - Scanning, assessment, and remediation</li>
			<li><strong>Incident Response (20%)</strong> - Detection, containment, and recovery</li>
			<li><strong>Reporting & Communication (17%)</strong> - Documentation and stakeholder communication</li>
		</ul>
	</div>
</div>

<style>
	.topics-grid a {
		text-decoration: none;
	}

	.topic-info h3 {
		color: var(--text-primary);
	}

	.progress-bar-container {
		height: 8px;
		background: var(--bg-card);
		border-radius: 4px;
		margin-bottom: 2rem;
		overflow: hidden;
	}

	.progress-bar {
		height: 100%;
		background: var(--accent);
		transition: width 0.3s ease;
		border-radius: 4px;
	}

	.domain-progress {
		height: 4px;
		background: var(--bg-secondary);
		border-radius: 2px;
		margin-top: 0.75rem;
		overflow: hidden;
	}

	.domain-progress-bar {
		height: 100%;
		background: var(--accent);
		transition: width 0.3s ease;
	}

	.domain-progress-text {
		font-size: 0.75rem;
		color: var(--text-dim);
		margin-top: 0.25rem;
		display: block;
	}

	.exam-info {
		margin-top: 3rem;
		padding-top: 2rem;
		border-top: 1px solid var(--border);
	}

	.exam-info h2 {
		color: var(--text-primary);
		margin-bottom: 1.5rem;
		font-size: 1.25rem;
	}

	.info-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.info-card {
		background: var(--bg-card);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 1rem;
		text-align: center;
	}

	.info-card h4 {
		color: var(--text-secondary);
		font-size: 0.8rem;
		margin-bottom: 0.5rem;
		text-transform: uppercase;
		letter-spacing: 0.5px;
	}

	.info-card p {
		color: var(--accent);
		font-weight: 600;
		font-size: 1rem;
	}

	.domains-breakdown h3 {
		color: var(--text-primary);
		font-size: 1rem;
		margin-bottom: 1rem;
	}

	.domains-breakdown ul {
		list-style: none;
		padding: 0;
	}

	.domains-breakdown li {
		color: var(--text-secondary);
		padding: 0.5rem 0;
		border-bottom: 1px solid var(--border);
		font-size: 0.9rem;
	}

	.domains-breakdown li:last-child {
		border-bottom: none;
	}

	.domains-breakdown strong {
		color: var(--accent);
	}
</style>
