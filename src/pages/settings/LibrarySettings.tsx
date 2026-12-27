import { CheckBox } from '../../components/check-box/CheckBox';
import { Choice, RadioGroup } from '../../components/radio-group/RadioGroup';
import { showLibrary, useHiddenLibraries } from '../../lib/hiddenLibraries';
import { Library } from '../../lib/libraries';
import { chooseType, LibraryType, TYPE_NAMES, useChosenTypes } from '../../lib/libraryTypes';
import { Setting } from './Setting';

const AUTOMATIC = 'automatic';
const TYPES = Object.entries(TYPE_NAMES) as [LibraryType, string][];
const NAMED = TYPES.map(([value, label]) => ({ value, label }));

/** Whether the start menu offers a library, and as what. */
export function LibrarySettings({ library }: { library: Library }) {
    const { Id, Name, automatic } = library;
    const hidden = useHiddenLibraries();
    const chosen = useChosenTypes()[Id];

    const choices: Choice<LibraryType | typeof AUTOMATIC>[] = [
        { value: AUTOMATIC, label: `Automatic (${TYPE_NAMES[automatic]})` },
        ...NAMED,
    ];

    const choose = (value: LibraryType | typeof AUTOMATIC) =>
        chooseType(Id, value === AUTOMATIC ? undefined : value);

    return (
        <>
            <Setting title={Name}>
                <CheckBox
                    label="Show on the start menu"
                    on={!hidden.includes(Id)}
                    first
                    onChange={(on) => showLibrary(Id, on)}
                />
            </Setting>
            <Setting title="Type">
                <div className="list library-types">
                    <RadioGroup
                        label="Type"
                        value={chosen ?? AUTOMATIC}
                        choices={choices}
                        onChange={choose}
                    />
                </div>
            </Setting>
        </>
    );
}
