import type { CSSProperties } from "react";

type Props = {
    className?: string
}

export default function SugarBlob({ className }: Props) {
    return (<>
    
        <div className={className ? `sugar-blob ${className}` : "sugar-blob"} style={style.scaleContainer} aria-hidden="true">
            <div style={style.blobBody}>
            <div style={style.blobBodyCanvas} />

                <div style={style.leftEye}>
                    <span style={style.iris} >
                        <span style={style.pupil} />
                    </span>
</div>
                <div style={style.rightEye}>
                    <span style={style.iris} >
                                                <span style={style.pupil} />

                                        </span>

</div>

                <div style={style.mouth}>
                    <div style={style.upperTeethRow}>
                        <span style={style.splitTeeth} />
                        <span style={style.splitTeeth2} />
                        <span style={style.splitTeeth3} />
  <span style={style.splitTeeth4} />
                        <span style={style.splitTeeth5} />

  <span style={style.splitTeeth6} />
                        <span style={style.splitTeeth7} />

                    </div>
                    <div style={style.tongue}>
                        <span style={style.split} />
                                        </div>

          </div>
          
          
          
            </div> {/* body */}

            



        </div>
       
    
    
    </>);
}


const style: Record<string, CSSProperties> = {
    scaleContainer: {
        position: 'relative',
        flex: 'none',
        backgroundColor: 'transparent',
    },

    blobBody: {
        position: 'absolute',
        WebkitBackdropFilter: 'blur(8px)',
        backdropFilter: 'blur(8px)',
        top: '1%',
        left: '1%',
        width: '98%',
        height: '98%',
        borderRadius: '5%',
        border: '1px solid rgb(140, 139, 126)',
        background: 'linear-gradient(to bottom, rgba(227, 220, 173, 0.67), rgba(186, 177, 168, 0.58), rgba(86, 86, 86, 0.5))',
   boxShadow: '0 12px 20px rgba(14, 14, 14, 0.86), 0 0 14px rgba(235, 226, 176, 0.5)'
    },

    blobBodyCanvas: {
        position: 'absolute',
        top: '0%',
        left: '0%',
        width: '100%',
        height: '100%',
                background: 'linear-gradient(to bottom, rgba(227, 220, 173, 1), rgba(186, 177, 168, 1), rgba(86, 86, 86, 1))',

      //  backgroundColor: 'rgb(237, 235, 225)',
        borderRadius: '5%',
    },

    leftEye: {
        position: 'absolute',
        top: '20%',
        left: '14%',
        width: '25%',
        height: '25%',
        backgroundColor: 'white',
                borderRadius: '50%',
   boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.9)'

    },

    rightEye: {
        position: 'absolute',
        top: '20%',
        right: '14%',
        width: '25%',
        height: '25%',
        backgroundColor: 'white',
                borderRadius: '50%',
   boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.9)'

    },

    iris: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '45%',
        height: '45%',
        backgroundColor: 'rgb(0, 11, 14)',
        borderRadius: '50%',
   boxShadow: 'inset 0 0 10px rgba(6, 128, 149, 0.92)'

    },
    

    pupil: {
        position: 'absolute',
        top: '20%',
        left: '44%',
        width: '55%',
        height: '55%',
        backgroundColor: 'white',
        borderRadius: '50%',
   boxShadow: 'inset 0 0 3px rgba(0, 0, 0, 0.9)'

    },

    mouth: {
        position: 'absolute',
        bottom: '24%',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '50%',
        height: '16%',
        background: 'radial-gradient(ellipse at center,rgb(68, 65, 57),  rgb(71, 70, 64), rgb(80, 78, 69))',
        borderBottomLeftRadius: '50%',
        borderBottomRightRadius: '50%',
                borderTopLeftRadius: '9%',
        borderTopRightRadius: '9%',
                border: '1px solid rgb(140, 139, 126)',
        boxShadow: 'inset 0 0 2px rgba(173, 171, 142, 0.79)',
                        overflow: 'hidden',



    },
    
    upperTeethRow: {
        position: 'absolute',
        top: '0%',
        left: '0%',
        width: '100%',
        height: '22%',
        background: 'linear-gradient(to bottom, rgb(248, 246, 237), rgb(255, 255, 254))',
        borderRadius: '2px',

    },

    splitTeeth: {
        position: 'absolute',
        top: 0,
        height: '100%',
        width: '.5%',
        background: 'rgba(9, 9, 9, 0.35)',
        left: '50%',
        transform: 'translateX(-50%)',
                boxShadow: '0 0 2px rgba(1, 1, 1, 0.79)'

    },
    
    splitTeeth2: {
        position: 'absolute',
        top: 0,
        height: '100%',
        width: '.5%',
        background: 'rgba(9, 9, 9, 0.35)',
        left: '35%',
                boxShadow: '0 0 2px rgba(1, 1, 1, 0.79)',

        transform: 'translateX(-50%)',
    },
    
    splitTeeth3: {
        position: 'absolute',
        top: 0,
        height: '100%',
        width: '.5%',
        background: 'rgba(9, 9, 9, 0.35)',
        left: '65%',
        transform: 'translateX(-50%)',
                boxShadow: '0 0 2px rgba(1, 1, 1, 0.79)'

    },
    
    splitTeeth4: {
        position: 'absolute',
        top: 0,
        height: '100%',
        width: '.5%',
        background: 'rgba(9, 9, 9, 0.35)',
        left: '80%',
        transform: 'translateX(-50%)',
        boxShadow: '0 0 2px rgba(1, 1, 1, 0.79)'
    },
    
    splitTeeth5: {
        position: 'absolute',
        top: 0,
        height: '100%',
        width: '.5%',
        background: 'rgba(9, 9, 9, 0.35)',
        left: '20%',
        transform: 'translateX(-50%)',
                boxShadow: '0 0 2px rgba(1, 1, 1, 0.79)'

    },
    
    splitTeeth6: {
        position: 'absolute',
        top: 0,
        height: '100%',
        width: '.5%',
        background: 'rgba(9, 9, 9, 0.35)',
        left: '95%',
        transform: 'translateX(-50%)',
                boxShadow: '0 0 2px rgba(1, 1, 1, 0.79)'

    },
    
    splitTeeth7: {
        position: 'absolute',
        top: 0,
        height: '100%',
        width: '.5%',
        background: 'rgba(9, 9, 9, 0.35)',
        left: '5%',
        transform: 'translateX(-50%)',
                boxShadow: '0 0 2px rgba(1, 1, 1, 0.79)'

},
    tongue: {
        position: 'absolute',
        bottom: '4%',
        left: '20%',
        width: '60%',
        height: '16%',
        background: 'rgb(194, 65, 93)',
        borderRadius: '50%',
boxShadow: '0 2px 3px rgb(194, 65, 93)',
    },
     split: {
        position: 'absolute',
        bottom: '0%',
        left: '50%',
        width: '2%',
        height: '98%',
        background: 'rgba(131, 34, 55, 0.79)',
        borderRadius: '6px',
    },
     
     

};