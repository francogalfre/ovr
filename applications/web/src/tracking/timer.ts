export function scheduleRepeatingTask(
  task: () => void,
  intervalInMilliseconds: number,
): () => void {
  const timerId = setInterval(task, intervalInMilliseconds);

  return function stopRepeatingTask(): void {
    clearInterval(timerId);
  };
}
