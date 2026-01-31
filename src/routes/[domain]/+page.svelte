<script lang="ts">
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import type { PageData } from './$types';

	export let data: PageData;

	const { domain } = data;

	let showAnswers: Record<number, boolean> = {};
	let selectedOptions: Record<number, string> = {};
	let showAllAnswers = false;
	let completedQuestions: Set<number> = new Set();
	let mounted = false;

	onMount(() => {
		// Load progress from localStorage
		const saved = localStorage.getItem(`cysa-progress-${domain.slug}`);
		if (saved) {
			try {
				const parsed = JSON.parse(saved);
				completedQuestions = new Set(parsed);
			} catch {}
		}
		mounted = true;
	});

	function saveProgress() {
		if (browser) {
			localStorage.setItem(
				`cysa-progress-${domain.slug}`,
				JSON.stringify([...completedQuestions])
			);
		}
	}

	function toggleAnswer(questionId: number) {
		const newValue = !showAnswers[questionId];
		showAnswers = { ...showAnswers, [questionId]: newValue };
		if (newValue) {
			completedQuestions = new Set([...completedQuestions, questionId]);
			saveProgress();
		}
	}

	function toggleAllAnswers() {
		showAllAnswers = !showAllAnswers;
		const newShowAnswers: Record<number, boolean> = {};
		const newCompleted = new Set(completedQuestions);
		for (const q of domain.questions) {
			newShowAnswers[q.id] = showAllAnswers;
			if (showAllAnswers) {
				newCompleted.add(q.id);
			}
		}
		showAnswers = newShowAnswers;
		completedQuestions = newCompleted;
		if (showAllAnswers) saveProgress();
	}

	function selectOption(questionId: number, letter: string) {
		selectedOptions = { ...selectedOptions, [questionId]: letter };
	}

	function resetProgress() {
		completedQuestions = new Set();
		selectedOptions = {};
		showAnswers = {};
		showAllAnswers = false;
		if (browser) {
			localStorage.removeItem(`cysa-progress-${domain.slug}`);
		}
	}

	// Helper functions for template - these read from reactive state
	function isSelected(questionId: number, letter: string): boolean {
		return selectedOptions[questionId] === letter;
	}

	function isCorrectOption(letter: string, correctAnswer: string): boolean {
		return correctAnswer.includes(letter);
	}

	function isIncorrect(questionId: number, letter: string, correctAnswer: string): boolean {
		return selectedOptions[questionId] === letter && !correctAnswer.includes(letter);
	}

	$: progress = domain.questions.length > 0
		? Math.round((completedQuestions.size / domain.questions.length) * 100)
		: 0;

	$: correctCount = domain.questions.filter(q => {
		const selected = selectedOptions[q.id];
		return selected && q.correctAnswer.includes(selected);
	}).length;

	$: answeredCount = Object.keys(selectedOptions).length;
</script>

<svelte:head>
	<title>{domain.name} | CySA+ Study Guide</title>
</svelte:head>

<a href="/" class="back-link">
	← Back to Topics
</a>

<header style="text-align: left; padding-left: 0;">
	<h1 style="font-size: 1.75rem;">{domain.name}</h1>
	<p>{domain.count} practice questions</p>
</header>

<div class="stats">
	<div class="stat">
		<span class="stat-label">Questions: </span>
		<span class="stat-value">{domain.count}</span>
	</div>
	<div class="stat">
		<span class="stat-label">Progress: </span>
		<span class="stat-value">{completedQuestions.size}/{domain.count} ({progress}%)</span>
	</div>
	{#if answeredCount > 0}
		<div class="stat">
			<span class="stat-label">Score: </span>
			<span class="stat-value">{correctCount}/{answeredCount}</span>
		</div>
	{/if}
</div>

<div class="progress-bar-container">
	<div class="progress-bar" style="width: {progress}%"></div>
</div>

<div class="controls">
	<button class="control-btn" on:click={toggleAllAnswers}>
		{showAllAnswers ? 'Hide All Answers' : 'Show All Answers'}
	</button>
	<button class="control-btn secondary" on:click={resetProgress}>
		Reset Progress
	</button>
</div>

<div class="questions-list">
	{#each domain.questions as question (question.id)}
		{@const questionSelected = selectedOptions[question.id]}
		{@const answerShown = showAnswers[question.id]}
		{@const isCompleted = completedQuestions.has(question.id)}

		<div class="question-card" class:completed={isCompleted}>
			<div class="question-header">
				<span class="question-number">Question {question.domainIndex}</span>
				{#if isCompleted}
					<span class="completed-badge">✓</span>
				{/if}
			</div>

			<p class="question-text">{question.text}</p>

			<div class="options">
				{#each question.options as option (option.letter)}
					{@const isThisSelected = questionSelected === option.letter}
					{@const isThisCorrect = question.correctAnswer.includes(option.letter)}
					{@const isThisIncorrect = isThisSelected && !isThisCorrect}

					<button
						class="option"
						class:selected={isThisSelected}
						class:correct={answerShown && isThisCorrect}
						class:incorrect={answerShown && isThisIncorrect}
						on:click={() => selectOption(question.id, option.letter)}
					>
						<span class="option-letter">{option.letter}.</span>
						<span class="option-text">{option.text}</span>
					</button>
				{/each}
			</div>

			<div class="answer-section">
				<button class="show-answer-btn" on:click={() => toggleAnswer(question.id)}>
					{answerShown ? 'Hide Answer' : 'Show Answer'}
				</button>

				{#if answerShown}
					<div class="answer-reveal">
						<p class="correct-answer">Correct Answer: {question.correctAnswer}</p>
						{#if question.communityVote}
							<p class="community-vote">Community Vote: {question.communityVote}</p>
						{/if}
					</div>
				{/if}
			</div>
		</div>
	{/each}
</div>

<style>
	.questions-list {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}

	.option {
		width: 100%;
		text-align: left;
		font-family: inherit;
	}

	.progress-bar-container {
		height: 6px;
		background: var(--bg-card);
		border-radius: 3px;
		margin-bottom: 1.5rem;
		overflow: hidden;
	}

	.progress-bar {
		height: 100%;
		background: var(--accent);
		transition: width 0.3s ease;
		border-radius: 3px;
	}

	.controls {
		display: flex;
		gap: 0.75rem;
		margin-bottom: 1.5rem;
		flex-wrap: wrap;
	}

	.control-btn {
		background: var(--accent-dim);
		color: var(--accent);
		border: 1px solid var(--accent);
		padding: 0.5rem 1rem;
		border-radius: 4px;
		cursor: pointer;
		font-family: inherit;
		font-size: 0.85rem;
		transition: all 0.2s ease;
	}

	.control-btn:hover {
		background: var(--accent);
		color: var(--bg-primary);
	}

	.control-btn.secondary {
		background: transparent;
		border-color: var(--border);
		color: var(--text-secondary);
	}

	.control-btn.secondary:hover {
		border-color: var(--error);
		color: var(--error);
		background: rgba(248, 113, 113, 0.1);
	}

	.question-card.completed {
		border-left: 3px solid var(--success);
	}

	.completed-badge {
		color: var(--success);
		font-weight: 600;
	}
</style>
