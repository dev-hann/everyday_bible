import { StateNotifier } from '../../src/provider/state_notifier';

/** The base of every provider, as a test makes one: the constructor is public here. */
export class TestNotifier<State> extends StateNotifier<State> {
  constructor(state: State) {
    super(state);
  }
}
