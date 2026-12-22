export type DeadlineRequest = {
  answer: Promise<string>;
  timeoutInMilliseconds: number;
  timeoutMessage: string;
};
