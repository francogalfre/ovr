export type DeadlineRequest<Answer> = {
  answer: Promise<Answer>;
  timeoutInMilliseconds: number;
  timeoutMessage: string;
};
