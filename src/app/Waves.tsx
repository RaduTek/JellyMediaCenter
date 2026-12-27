/** The background of the song list: thin waves that drift through a blue haze. */
export const Waves = ({ on }: { on: boolean }) => (
    <div className={on ? 'waves on' : 'waves'} aria-hidden>
        <i className="thick" />
        <i />
        <i />
        <i />
        <i />
    </div>
);
