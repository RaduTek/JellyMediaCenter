import { Reading } from '../../components/reading/Reading';
import { ControllerMap } from '../../icons';
import { CONTROLLER } from './keys';
import { KeyTable } from './KeyTable';

export function Controller() {
    return (
        <Reading label="Controller">
            <ControllerMap className="controller-map" role="img" aria-label="Buttons" />
            {CONTROLLER.map((group) => (
                <KeyTable key={group.title} {...group} />
            ))}
            <h3>If it does not respond</h3>
            <p>
                Press any button once: browsers only report a controller after that. It works while
                this page has the focus, over https or on localhost, and if the browser knows the
                layout of the controller.
            </p>
            <p>
                Until a key was pressed or the page was clicked, a browser may not let a controller
                start sound or video, unless autoplay is allowed.
            </p>
        </Reading>
    );
}
