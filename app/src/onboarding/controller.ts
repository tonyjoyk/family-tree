import type { FamilyRepository } from '../store/repository';
import type { PhoneSettingsStore } from '../store/settings';
import {
  finish,
  reconcile,
  saveMe,
  saveParent,
  saveWords,
  skipParent,
  skipWords,
  type FlowState,
  type MeInput,
  type ParentInput,
  type ParentSlot,
  type SameFamilyAnswer,
  type StepResult,
  type WordsChoice,
} from './flow';

/**
 * Runs the first-run steps against the stores. Each step is worked out in
 * full first (flow.ts), then saved: the family data once, then the phone
 * settings once. A step that is invalid or needs an answer saves nothing.
 */
export class OnboardingController {
  constructor(
    private readonly repo: FamilyRepository,
    private readonly settings: PhoneSettingsStore,
  ) {}

  state(): FlowState {
    return { data: this.repo.getData(), settings: this.settings.get() };
  }

  private async commit(next: FlowState): Promise<void> {
    if (next.data !== this.repo.getData()) await this.repo.apply(() => next.data);
    if (next.settings !== this.settings.get()) await this.settings.update(() => next.settings);
  }

  private async run(step: (s: FlowState) => StepResult): Promise<StepResult> {
    const result = step(this.state());
    if (result.kind === 'saved') await this.commit(result.state);
    return result;
  }

  /** After loading: repair a step that was saved but not moved on (see flow.ts reconcile). */
  async reconcile(): Promise<void> {
    const before = this.state();
    const after = reconcile(before);
    if (after !== before) await this.commit(after);
  }

  saveMe(input: MeInput) {
    return this.run((s) => saveMe(s, input));
  }
  saveParent(slot: ParentSlot, input: ParentInput, answer?: SameFamilyAnswer) {
    return this.run((s) => saveParent(s, slot, input, answer));
  }
  skipParent(slot: ParentSlot) {
    return this.run((s) => skipParent(s, slot));
  }
  saveWords(choice: WordsChoice) {
    return this.run((s) => saveWords(s, choice));
  }
  skipWords() {
    return this.run((s) => skipWords(s));
  }
  finish() {
    return this.run((s) => finish(s));
  }
}
